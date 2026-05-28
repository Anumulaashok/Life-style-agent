import { Router } from 'express';

import { authService } from '../services/AuthService.js';

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const { email, password, displayName } = req.body as {
    email?: string;
    password?: string;
    displayName?: string;
  };
  if (!email || !password) {
    res.status(400).json({ error: 'email and password required' });
    return;
  }
  try {
    const user = await authService.register(email, password, displayName);
    const login = await authService.login(email, password);
    res.json({ user, token: login?.token });
  } catch (e) {
    res.status(409).json({ error: e instanceof Error ? e.message : 'register failed' });
  }
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'email and password required' });
    return;
  }
  const result = await authService.login(email, password);
  if (!result) {
    res.status(401).json({ error: 'invalid credentials' });
    return;
  }
  res.json(result);
});

authRouter.get('/me', (req, res) => {
  const auth = req.headers.authorization?.replace('Bearer ', '');
  if (!auth) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  const session = authService.verifyToken(auth);
  if (!session) {
    res.status(401).json({ error: 'invalid token' });
    return;
  }
  res.json({ userId: session.userId, email: session.email });
});
