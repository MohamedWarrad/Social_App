import express from "express";
import mongoose from "mongoose";

import { DB_URI_ATLAS } from "../config/env.config";

export const bootstrapDB = async (app: express.Application, port: number) => {
  try {
    await mongoose.connect(DB_URI_ATLAS, { serverSelectionTimeoutMS: 30000 });
    console.log(`DB connected successfully`);
    app.listen(port, () => {
      console.log(`Server is running at port ${port}`);
    });
  } catch (error) {
    console.log(`Failed to connect on DB`);
  }
};

export default bootstrapDB;
