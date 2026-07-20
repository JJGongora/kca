import redis from "redis";

const client = redis.createClient({
    url: process.env.REDIS_URL || 'redis://127.0.0.1:6379'
});

client.on('error', (err) => console.log('\n\n===============\n[Redis] ❗❗ Redis client error', err));

(async () => {
    if (!client.isOpen) {
        await client.connect();
        console.log("\n\n===============\n[Redis] ✅✅ Redis conectado.");
    }
})();

export default client;