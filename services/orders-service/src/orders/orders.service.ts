import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { KafkaService } from '../kafka/kafka.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto, OrderStatus } from './dto/update-order-status.dto';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private kafkaService: KafkaService,
  ) {}

  async create(userId: string, createOrderDto: CreateOrderDto) {
    // Calcular total de cada item e total do pedido
    const itemsWithTotal = createOrderDto.items.map((item) => ({
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.quantity * item.unitPrice,
    }));

    const totalAmount = itemsWithTotal.reduce(
      (sum, item) => sum + item.totalPrice,
      0,
    );

    // Criar pedido com itens
    const order = await this.prisma.order.create({
      data: {
        userId,
        shippingAddress: createOrderDto.shippingAddress,
        totalAmount: new Decimal(totalAmount),
        items: {
          create: itemsWithTotal.map((item) => ({
            productName: item.productName,
            quantity: item.quantity,
            unitPrice: new Decimal(item.unitPrice),
            totalPrice: new Decimal(item.totalPrice),
          })),
        },
      },
      include: {
        items: true,
      },
    });

    // Emitir evento de pedido criado
    await this.kafkaService.emitOrderCreated({
      orderId: order.id,
      userId: order.userId,
      totalAmount: Number(order.totalAmount),
      itemsCount: order.items.length,
      shippingAddress: order.shippingAddress,
    });

    return this.formatOrder(order);
  }

  async findAll(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { userId },
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where: { userId } }),
    ]);

    return {
      items: orders.map(this.formatOrder),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(orderId: string, userId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Pedido não encontrado');
    }

    return this.formatOrder(order);
  }

  async updateStatus(
    orderId: string,
    userId: string,
    updateStatusDto: UpdateOrderStatusDto,
  ) {
    // Buscar pedido atual
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
    });

    if (!order) {
      throw new NotFoundException('Pedido não encontrado');
    }

    // Validar transição de status
    this.validateStatusTransition(order.status as OrderStatus, updateStatusDto.status);

    const previousStatus = order.status;

    // Atualizar status
    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: updateStatusDto.status },
      include: { items: true },
    });

    // Emitir evento de atualização de status
    await this.kafkaService.emitOrderStatusUpdated({
      orderId: updatedOrder.id,
      userId: updatedOrder.userId,
      previousStatus,
      newStatus: updateStatusDto.status,
    });

    return this.formatOrder(updatedOrder);
  }

  async cancel(orderId: string, userId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
    });

    if (!order) {
      throw new NotFoundException('Pedido não encontrado');
    }

    // Só pode cancelar pedidos pendentes ou confirmados
    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestException(
        'Não é possível cancelar um pedido que já está em processamento',
      );
    }

    const previousStatus = order.status;

    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.CANCELLED },
      include: { items: true },
    });

    // Emitir evento
    await this.kafkaService.emitOrderStatusUpdated({
      orderId: updatedOrder.id,
      userId: updatedOrder.userId,
      previousStatus,
      newStatus: OrderStatus.CANCELLED,
    });

    return this.formatOrder(updatedOrder);
  }

  private validateStatusTransition(
    currentStatus: OrderStatus,
    newStatus: OrderStatus,
  ) {
    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
      [OrderStatus.CONFIRMED]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
      [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED],
      [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
      [OrderStatus.DELIVERED]: [],
      [OrderStatus.CANCELLED]: [],
    };

    if (!validTransitions[currentStatus]?.includes(newStatus)) {
      throw new BadRequestException(
        `Não é possível alterar o status de ${currentStatus} para ${newStatus}`,
      );
    }
  }

  private formatOrder(order: any) {
    return {
      ...order,
      totalAmount: Number(order.totalAmount),
      items: order.items?.map((item: any) => ({
        ...item,
        unitPrice: Number(item.unitPrice),
        totalPrice: Number(item.totalPrice),
      })),
    };
  }
}
