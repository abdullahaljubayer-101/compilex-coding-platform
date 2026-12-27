import { z } from "zod";

// Zod would try once whether it may turn text into code. Our security headers forbid that, so it must not even ask.
// This has to run before any schema is made, so it is the first import of the app.
z.config({ jitless: true });
