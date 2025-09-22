import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';


dotenv.config();


export interface AuthRequest extends Request {
user?: any;
}


export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
const authHeader = req.headers.authorization;
if (!authHeader) return res.status(401).json({ error: 'Missing authorization header' });


const token = authHeader.split(' ')[1];
if (!token) return res.status(401).json({ error: 'Malformed authorization header' });


try {
const secret = process.env.JWT_SECRET as string;
const payload = jwt.verify(token, secret);
req.user = payload;
next();
} catch (err) {
return res.status(401).json({ error: 'Invalid or expired token' });
}
}