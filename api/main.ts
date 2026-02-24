
import { app } from "./setup";

const PORT = process.env.PORT || 4001;
const HOST = process.env.HOST || "localhost";



app.listen(
  {
    port: PORT,
    hostname: HOST,
  },
  ({ hostname, port }) => {
    console.log(`Listening on http://${hostname}:${port}`);
    // console.log(`Checkout the docs at http://${hostname}:${port}/api/docs`);
  }
);
