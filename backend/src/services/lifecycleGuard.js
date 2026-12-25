import { randomUUID } from 'node:crypto';

export function createLifecycleUseCases(repository) {
  async function withLifecycleGuard(action) {
    const token = randomUUID();
    let acquired = false;
    while (!acquired) {
      try {
        const lock = await repository.acquire(token, new Date());
        acquired = lock?.token === token;
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
      if (!acquired) await new Promise((resolve) => setTimeout(resolve, 50));
    }
    const heartbeat = setInterval(() => { repository.heartbeat(token).catch(() => {}); }, 30_000);
    heartbeat.unref?.();
    try { return await action(); }
    finally {
      clearInterval(heartbeat);
      await repository.release(token);
    }
  }
  return Object.freeze({ withLifecycleGuard });
}
