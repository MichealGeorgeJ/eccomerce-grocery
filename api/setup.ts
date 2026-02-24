import { Product, ProductVariant } from "@/models/product";
import { ProductCategory } from "@/models/product-category";
import cors from "@elysiajs/cors";
import { cron } from "@elysiajs/cron";
import { swagger } from "@elysiajs/swagger";
import { logger } from "@rasla/logify";
import dayjs from "dayjs";
import { Elysia } from "elysia";
import { connect } from "mongoose";
import { baseRouter } from "./src/controllers";


try {
  await connect(process.env.DB_URL as string, {
    dbName: "E-commerce",
  });
  console.log("Connected to MongoDB");
} catch (e) {
  console.log(e);
}

const app = new Elysia();
app.use(cors({
  // origin: 'http://localhost:5173', 
  credentials: true,
}));



app.use(
  swagger()
);

// @ts-ignore
app.use(logger({ console: true, skip: ["/docs", "/docs/json"] }));

app.use(baseRouter);



app.onError(({ code, error, set }) => {
  set.status = "Internal Server Error";
  return {
    message: error,
    ok: false,
  };
});



// setInterval(() => {
//   broadcastMessage("New Order Received");
// }, 2000);

export { app };
