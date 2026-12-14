import mongoose, {
  type HydratedDocument,
  type Model,
  Schema,
} from "mongoose";

export interface EventAttributes {
  title: string;
  slug: string;
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: string;
  time: string;
  mode: string;
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export type EventDocument = HydratedDocument<EventAttributes>;

const requiredText = {
  type: String,
  required: true,
  trim: true,
  minlength: 1,
} as const;

const nonEmptyStringArray = {
  type: [String],
  required: true,
  validate: {
    validator: (values: string[]) =>
      Array.isArray(values) && values.length > 0 && values.every((value) => value.trim().length > 0),
    message: "Must contain at least one non-empty value.",
  },
} as const;

const EventSchema = new Schema<EventAttributes>(
  {
    title: requiredText,
    slug: { type: String, required: true, trim: true },
    description: requiredText,
    overview: requiredText,
    image: requiredText,
    venue: requiredText,
    location: requiredText,
    date: requiredText,
    time: requiredText,
    mode: requiredText,
    audience: requiredText,
    agenda: nonEmptyStringArray,
    organizer: requiredText,
    tags: nonEmptyStringArray,
  },
  { timestamps: true }
);

EventSchema.index({ slug: 1 }, { unique: true });

function createSlug(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeTime(time: string): string {
  const match = /^(\d{1,2}):(\d{2})\s*([AaPp][Mm])?$/.exec(time.trim());

  if (!match) {
    throw new Error("Event time must use HH:mm or h:mm AM/PM format.");
  }

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toLowerCase();

  if (minutes > 59 || hours > (meridiem ? 12 : 23) || hours < (meridiem ? 1 : 0)) {
    throw new Error("Event time is invalid.");
  }

  if (meridiem) {
    hours = (hours % 12) + (meridiem === "pm" ? 12 : 0);
  }

  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
}

EventSchema.pre("validate", function (this: EventDocument) {
  // Populate the generated required field before Mongoose runs required validation.
  if (this.isNew && !this.slug) {
    this.slug = createSlug(this.title);
  }
});

EventSchema.pre("save", function (this: EventDocument) {
  // Rebuild the URL-safe slug only when a new title is introduced.
  if (this.isModified("title")) {
    this.slug = createSlug(this.title);

    if (!this.slug) {
      throw new Error("Event title must contain letters or numbers.");
    }
  }

  // Persist a single ISO date representation and a 24-hour time format.
  if (this.isModified("date")) {
    const parsedDate = new Date(this.date);

    if (Number.isNaN(parsedDate.getTime())) {
      throw new Error("Event date must be a valid date.");
    }

    this.date = parsedDate.toISOString();
  }

  if (this.isModified("time")) {
    this.time = normalizeTime(this.time);
  }
});

export const Event =
  (mongoose.models.Event as Model<EventAttributes> | undefined) ??
  mongoose.model<EventAttributes>("Event", EventSchema);
