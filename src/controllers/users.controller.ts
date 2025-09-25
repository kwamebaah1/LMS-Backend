import { Request, Response } from 'express';
import { prisma } from '../prismaClient';

export async function getAllUsers(req: Request, res: Response) {
  try {
    const users = await prisma.user.findMany({ 
      select: { 
        id: true, 
        email: true, 
        firstName: true,
        lastName: true,
        role: true, 
        createdAt: true, 
        updatedAt: true 
      } 
    });
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getUserById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const user = await prisma.user.findUnique({ 
      where: { id }, 
      select: { 
        id: true, 
        email: true, 
        firstName: true,
        lastName: true,
        role: true, 
        createdAt: true, 
        updatedAt: true 
      } 
    });
    
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}