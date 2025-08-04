import * as amqp from 'amqplib';
import { CONFIG } from '../config/constants';
import { StreetMessage } from '../types';

export class QueueService {
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;

  async connect(): Promise<void> {
    try {
      this.connection = await amqp.connect(CONFIG.RABBITMQ.URL);
      this.channel = await this.connection.createChannel();
      
      await this.channel.assertQueue(CONFIG.RABBITMQ.QUEUE_NAME, {
        durable: true
      });
      
      console.log('Connected to RabbitMQ');
    } catch (error) {
      console.error('Failed to connect to RabbitMQ:', error);
      throw error;
    }
  }

  async publishMessage(message: StreetMessage): Promise<void> {
    if (!this.channel) {
      throw new Error('Channel not initialized. Call connect() first.');
    }

    const messageBuffer = Buffer.from(JSON.stringify(message));
    
    this.channel.sendToQueue(
      CONFIG.RABBITMQ.QUEUE_NAME,
      messageBuffer,
      { persistent: true }
    );
  }

  async consumeMessages(
    callback: (message: StreetMessage) => Promise<void>
  ): Promise<void> {
    if (!this.channel) {
      throw new Error('Channel not initialized. Call connect() first.');
    }

    await this.channel.prefetch(CONFIG.RABBITMQ.PREFETCH_COUNT);

    this.channel.consume(
      CONFIG.RABBITMQ.QUEUE_NAME,
      async (msg) => {
        if (!msg) return;

        try {
          const message: StreetMessage = JSON.parse(msg.content.toString());
          await callback(message);
          this.channel!.ack(msg);
        } catch (error) {
          console.error('Error processing message:', error);
          this.channel!.nack(msg, false, true);
        }
      }
    );

    console.log('Started consuming messages from queue');
  }

  async disconnect(): Promise<void> {
    if (this.channel) {
      await this.channel.close();
    }
    if (this.connection) {
      await this.connection.close();
    }
    console.log('Disconnected from RabbitMQ');
  }
}