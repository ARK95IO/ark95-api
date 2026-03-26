import amqplib, { Channel, Connection } from 'amqplib';

let connection: Connection | null = null;
let channel: Channel | null = null;

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://localhost:5672';

export async function getChannel(): Promise<Channel> {
  if (channel) return channel;

  connection = await amqplib.connect(RABBITMQ_URL);
  channel = await connection.createChannel();

  // Declare queues used by the worker
  await channel.assertQueue('email.send', { durable: true });
  await channel.assertQueue('report.generate', { durable: true });
  await channel.assertQueue('order.process', { durable: true });
  await channel.assertQueue('notification.push', { durable: true });

  console.log('[RabbitMQ] Connected and queues declared');
  return channel;
}

export async function publishToQueue(queue: string, data: Record<string, any>): Promise<void> {
  const ch = await getChannel();
  ch.sendToQueue(queue, Buffer.from(JSON.stringify(data)), { persistent: true });
}
