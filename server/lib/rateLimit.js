// The AI plan limit: each user may ask for a few plans an hour (protects the API key's quota and bill).
// Counts are kept in the database because Vercel runs many short-lived copies of the server,
// and a counter in memory would start from zero in each one.

export const GENERATIONS_PER_HOUR = 10;
const HOUR = 60 * 60 * 1000;

// Used only until the PlanGeneration table exists (before `npm run db:push`).
const memory = new Map();
function allowInMemory(userId, now) {
    const times = (memory.get(userId) || []).filter((t) => now - t < HOUR);
    if (times.length >= GENERATIONS_PER_HOUR) return false;
    times.push(now);
    memory.set(userId, times);
    return true;
}

const missingTable = (error) => error?.code === "P2021";

export async function allowGeneration(db, userId, now = Date.now()) {
    try {
        const used = await db.planGeneration.count({ where: { userId, createdAt: { gt: new Date(now - HOUR) } } });
        if (used >= GENERATIONS_PER_HOUR) return false;
        await db.planGeneration.create({ data: { userId } });
        // Old rows are no longer needed for the count.
        await db.planGeneration.deleteMany({ where: { createdAt: { lt: new Date(now - 24 * HOUR) } } });
        return true;
    } catch (error) {
        if (!missingTable(error)) throw error;
        console.warn("PlanGeneration table missing; run `npm run db:push`. Using the in-memory limit for now.");
        return allowInMemory(userId, now);
    }
}
