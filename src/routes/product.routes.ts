import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import redis from '../config/redis';

const router = Router();
const prisma = new PrismaClient();

router.get('/', async (_req, res) => {
  const cached = await redis.get('products:all');
  if (cached) return res.json(JSON.parse(cached));

  const products = await prisma.product.findMany({ orderBy: { createdAt: 'desc' } });
  await redis.set('products:all', JSON.stringify(products), 'EX', 300);
  res.json(products);
});

router.get('/:id', async (req, res) => {
  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product) return res.status(404).json({ message: 'Not found' });
  res.json(product);
});

router.post('/', async (req, res) => {
  const { name, price, category } = req.body;
  const product = await prisma.product.create({ data: { name, price, category } });
  await redis.del('products:all');
  res.status(201).json(product);
});

router.patch('/:id', async (req, res) => {
  const product = await prisma.product.update({ where: { id: req.params.id }, data: req.body });
  await redis.del('products:all');
  res.json(product);
});

router.delete('/:id', async (req, res) => {
  await prisma.product.delete({ where: { id: req.params.id } });
  await redis.del('products:all');
  res.status(204).end();
});

export default router;
