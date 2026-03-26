import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { publishToQueue } from '../config/rabbitmq';

const router = Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  const orders = await prisma.order.findMany({
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders);
});

router.post('/', async (req, res) => {
  const { userId, items } = req.body;

  // Calculate total
  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i: any) => i.productId) } },
  });

  let total = 0;
  const orderItems = items.map((item: any) => {
    const product = products.find((p) => p.id === item.productId)!;
    total += product.price * item.quantity;
    return { productId: item.productId, quantity: item.quantity, price: product.price };
  });

  const order = await prisma.order.create({
    data: { userId, total, items: { create: orderItems } },
    include: { items: true },
  });

  // Send to worker via RabbitMQ for processing
  await publishToQueue('order.process', { orderId: order.id, userId });

  // Notify user via queue
  await publishToQueue('notification.push', {
    userId,
    type: 'order',
    title: 'Order placed!',
    message: `Your order #${order.id.slice(0, 8)} has been placed.`,
  });

  res.status(201).json(order);
});

router.get('/:id/status', async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: req.params.id }, select: { status: true } });
  if (!order) return res.status(404).json({ message: 'Not found' });
  res.json(order);
});

export default router;
