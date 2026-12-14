import mongoose, {
  type HydratedDocument,
  type Model,
  Schema,
  Types,
} from "mongoose";
import { Event } from "./event.model";

export interface BookingAttributes {
  eventId: Types.ObjectId;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export type BookingDocument = HydratedDocument<BookingAttributes>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const BookingSchema = new Schema<BookingAttributes>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: [EMAIL_PATTERN, "Please provide a valid email address."],
    },
  },
  { timestamps: true }
);

BookingSchema.pre("save", async function (this: BookingDocument) {
  // Ensure bookings cannot reference an event that has been deleted or never existed.
  const eventExists = await Event.exists({ _id: this.eventId });

  if (!eventExists) {
    throw new Error("Cannot create a booking for an event that does not exist.");
  }
});

export const Booking =
  (mongoose.models.Booking as Model<BookingAttributes> | undefined) ??
  mongoose.model<BookingAttributes>("Booking", BookingSchema);
