import { Request, Response } from 'express';
import { prisma } from '../prismaClient';


export async function getAllUsers(req: Request, res: Response) {
const users = await prisma.user.findMany({ select: { id: true, email: true, role: true, createdAt: true, updatedAt: true } });
res.json(users);
}


export async function getUserById(req: Request, res: Response) {
const id = Number(req.params.id);
const user = await prisma.user.findUnique({ where: { id }, select: { id: true, email: true, role: true, createdAt: true, updatedAt: true } });
if (!user) return res.status(404).json({ error: 'User not found' });
res.json(user);
}