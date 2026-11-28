import mongoose from "mongoose";
import { toJSON } from "./toJSON.js";

const authorSchema = new mongoose.Schema(
  {
    //author name
    name: {
      type: String,
      required: true,
      trim: true,//clean spaces
      minlength: 1,
      maxlength: 100,
      unique: true,//409 
    },
    born: {
      type: Number,
      min: 1000,
      max: new Date().getFullYear(),
      validate: {
        validator: Number.isInteger,//refuse decimal numbers
        message: "Birth year must be an integer.",
      },
    },
  },
  {
    timestamps: true,
    toJSON: { transform: toJSON },
  },
);

export default mongoose.model("Author", authorSchema);