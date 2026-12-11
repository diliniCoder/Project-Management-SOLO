// Lets a request through only when Clerk has verified a signed-in user.
export const protect = async (req, res, next) => {
    try {
        const { userId } = await req.auth();
        if (!userId) return res.status(401).json({ message: "Please sign in" });
        return next();
    } catch (error) {
        console.error("Auth check failed:", error.message);
        return res.status(401).json({ message: "Please sign in" });
    }
};
