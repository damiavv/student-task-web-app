"use strict";

const {z} = require("zod");

// Limits shared with web/src/lib/validation.js (that copy is UX only — this one is the real check).
const LIMITS = {
  title: 120,
  description: 1000,
  subject: 40,
  subtaskText: 120,
  subtasks: 20,
  estimatedMinutes: 1440,
  displayName: 50,
  studyMinutes: 180,
  dueDateYears: 5,
};

const TYPES = ["assignment", "quiz", "exam", "project", "lab", "reading", "other"];
const PRIORITIES = ["low", "medium", "high"];
const STATUSES = ["todo", "in_progress", "done"];

// Control characters except tab (\t) and newline (\n), which multi-line text may keep.
// eslint-disable-next-line no-control-regex
const CONTROL_MULTILINE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g;
// eslint-disable-next-line no-control-regex
const CONTROL_ALL = /[\u0000-\u001F\u007F-\u009F]/g;

/**
 * A string that is stripped of control characters and trimmed before its length is checked.
 * @param {{min?: number, max: number, multiline?: boolean, label: string}} opts
 * @return {z.ZodType<string>}
 */
function cleanText({min = 0, max, multiline = false, label}) {
  const pattern = multiline ? CONTROL_MULTILINE : CONTROL_ALL;
  return z
      .string({error: `${label} must be text.`})
      .max(max * 4, `${label} is too long.`) // cheap guard before transforming huge input
      .transform((s) => s.replace(pattern, "").trim())
      .pipe(
          z.string()
              .min(min, min === 1 ? `${label} is required.` : `${label} is too short.`)
              .max(max, `${label} must be at most ${max} characters.`),
      );
}

const idString = (label) =>
  z.string({error: `${label} is required.`})
      .min(1, `${label} is required.`)
      .max(128, `${label} is invalid.`)
      .regex(/^[A-Za-z0-9_-]+$/, `${label} is invalid.`);

const taskId = idString("Task ID");

const dueDate = z
    .union([z.null(), z.iso.datetime({offset: true, error: "Due date is invalid."})])
    .transform((value, ctx) => {
      if (value === null) return null;
      const date = new Date(value);
      const limit = LIMITS.dueDateYears * 365.25 * 24 * 60 * 60 * 1000;
      if (Number.isNaN(date.getTime()) || Math.abs(date.getTime() - Date.now()) > limit) {
        ctx.addIssue({code: "custom", message: "Due date must be within 5 years of today."});
        return z.NEVER;
      }
      return date;
    });

const subtask = z
    .object({
      id: z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/, "Subtask ID is invalid."),
      text: cleanText({min: 1, max: LIMITS.subtaskText, label: "Subtask"}),
      done: z.boolean(),
    })
    .strict();

const subtasks = z
    .array(subtask)
    .max(LIMITS.subtasks, `A task can have at most ${LIMITS.subtasks} subtasks.`)
    .refine((list) => new Set(list.map((s) => s.id)).size === list.length, "Subtask IDs must be unique.");

const editable = {
  title: cleanText({min: 1, max: LIMITS.title, label: "Title"}),
  description: cleanText({max: LIMITS.description, multiline: true, label: "Description"}),
  subject: cleanText({max: LIMITS.subject, label: "Subject"}),
  type: z.enum(TYPES, {error: "Type is invalid."}),
  priority: z.enum(PRIORITIES, {error: "Priority is invalid."}),
  status: z.enum(STATUSES, {error: "Status is invalid."}),
  dueDate,
  estimatedMinutes: z
      .number({error: "Estimated time must be a number."})
      .int("Estimated time must be whole minutes.")
      .min(0, "Estimated time cannot be negative.")
      .max(LIMITS.estimatedMinutes, "Estimated time must be at most 24 hours.")
      .nullable(),
  subtasks,
};

const createTaskSchema = z
    .object({
      title: editable.title,
      description: editable.description.default(""),
      subject: editable.subject.default(""),
      type: editable.type.default("other"),
      priority: editable.priority.default("medium"),
      status: editable.status.default("todo"),
      dueDate: editable.dueDate.default(null),
      estimatedMinutes: editable.estimatedMinutes.default(null),
      subtasks: editable.subtasks.default([]),
    })
    .strict();

const updateTaskSchema = z
    .object({
      taskId,
      title: editable.title.optional(),
      description: editable.description.optional(),
      subject: editable.subject.optional(),
      type: editable.type.optional(),
      priority: editable.priority.optional(),
      status: editable.status.optional(),
      dueDate: editable.dueDate.optional(),
      estimatedMinutes: editable.estimatedMinutes.optional(),
      subtasks: editable.subtasks.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 1, "Nothing to update.");

const taskIdSchema = z.object({taskId}).strict();

const toggleSubtaskSchema = z.object({taskId, subtaskId: idString("Subtask ID")}).strict();

const studySessionSchema = z
    .object({
      taskId: taskId.optional(),
      minutes: z
          .number({error: "Minutes must be a number."})
          .int("Minutes must be whole numbers.")
          .min(1, "A session must be at least 1 minute.")
          .max(LIMITS.studyMinutes, `A session can be at most ${LIMITS.studyMinutes} minutes.`),
    })
    .strict();

const profileSchema = z
    .object({
      displayName: cleanText({min: 1, max: LIMITS.displayName, label: "Name"}).optional(),
    })
    .strict();

module.exports = {
  LIMITS,
  TYPES,
  PRIORITIES,
  STATUSES,
  createTaskSchema,
  updateTaskSchema,
  taskIdSchema,
  toggleSubtaskSchema,
  studySessionSchema,
  profileSchema,
};
