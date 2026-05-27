declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string; jti: string };
    }
  }
}

export {};
