import { app } from "./app.js";
import { config } from "./config.js";

app.listen(config.PORT, () => {
  console.log(`Fit Nova API listening on port ${config.PORT}`);
});
