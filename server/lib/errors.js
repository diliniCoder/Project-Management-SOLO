// Express 5 forwards errors thrown in async handlers here, so controllers can just `throw`.

export function notFound(req, res) {
    res.status(404).json({ message: `No route for ${req.method} ${req.path}` });
}

// Maps an error to the status and message the client is allowed to see.
export function toResponse(error) {
    if (error?.code === "P2002") return { status: 409, body: { message: "That already exists" } };
    if (error?.code === "P2025") return { status: 404, body: { message: "Not found" } };
    if (error?.type === "entity.too.large") return { status: 413, body: { message: "Request is too large" } };

    const status = Number.isInteger(error?.status) && error.status >= 400 && error.status < 600 ? error.status : 500;
    if (status >= 500 && status !== 502 && status !== 503) {
        // Never send internal details (SQL, stack, keys) to the browser.
        return { status, body: { message: "Something went wrong. Please try again." } };
    }
    const body = { message: error.message };
    if (Array.isArray(error.errors)) body.errors = error.errors;
    return { status, body };
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
    const { status, body } = toResponse(error);
    if (status >= 500) console.error(`[${req.method} ${req.path}]`, error);
    if (res.headersSent) return;
    res.status(status).json(body);
}
