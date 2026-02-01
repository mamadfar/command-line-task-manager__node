import fs from "fs";

import 'dotenv/config'
import axios, { AxiosRequestConfig } from "axios";
import { input, confirm, select } from "@inquirer/prompts";
import { stringify, parse } from "csv/sync";

import DB from "./db.js";
import Task from "./task.js";
import ErrorUtil from "./utils/Error.util.js";
import { ITask } from "./types/task.type.js";

export default class Action {
  static list() {
    const tasks = Task.getAllTasks(true);
    if (tasks.length) {
      console.table(tasks);
    } else {
      ErrorUtil.consoleMessage("No tasks found.", "warn");
    }
  }
  static async add() {
    const title = await input({
      message: "Enter task title:",
      validate: (title: string) => {
        if (title.length < 3) {
          return "Title must be at least 3 characters long.";
        }
        return true;
      },
    });
    const completed = await confirm({
      message: "Is the task completed?",
      default: false,
    });
    try {
      const task = new Task(title, completed);
      task.save();
      ErrorUtil.consoleMessage(
        `Task "${title}" added successfully with ID ${task.id}.`,
        "success",
      );
    } catch (error) {
      ErrorUtil.consoleMessage((error as any).message, "error");
    }
  }

  static async delete() {
    const tasks = Task.getAllTasks(true);

    const id = await select({
      message: "Select a task to delete:",
      choices: tasks.map((task) => ({
        name: `[#${task.id}] ${task.title} (Completed: ${task.completed})`,
        value: Number(task.id),
      })),
    });

    try {
      DB.deleteTaskById(id);
      ErrorUtil.consoleMessage(
        `Task with ID ${id} deleted successfully.`,
        "success",
      );
    } catch (error) {
      ErrorUtil.consoleMessage((error as any).message, "error");
    }
  }

  static async deleteAll() {
    const answer = await confirm({
      message: "Are you sure you want to delete all tasks?",
      default: false,
    });

    if (answer) {
      try {
        DB.resetDB();
        ErrorUtil.consoleMessage(
          "All tasks have been deleted successfully.",
          "success",
        );
      } catch (error) {
        ErrorUtil.consoleMessage((error as any).message, "error");
      }
    } else {
      ErrorUtil.consoleMessage(
        "Operation cancelled. No tasks were deleted.",
        "warn",
      );
    }
  }
  static async edit() {
    const tasks = Task.getAllTasks(true);

    const id = await select({
      message: "Select a task to edit:",
      choices: tasks.map((task) => ({
        name: `${task.title} (Completed: ${task.completed})`,
        value: Number(task.id),
      })),
    });
    const task = Task.getTaskById(id);
    const newTitle = await input({
      message: "Enter new task title:",
      default: task ? task.title : "",
      prefill: "editable",
      validate: (title: string) => {
        if (title.length < 3) {
          return "Title must be at least 3 characters long.";
        }
        return true;
      },
    });
    const newCompleted = await confirm({
      message: "Is the task completed?",
      default: task ? task.completed : false,
    });
    try {
      DB.saveTask(newTitle, newCompleted, id);
      ErrorUtil.consoleMessage(
        `Task with ID ${id} edited successfully.`,
        "success",
      );
    } catch (error) {
      ErrorUtil.consoleMessage((error as any).message, "error");
    }
  }
  static async export() {
    const filename = await input({
      message: "Enter the filename to export tasks to:",
      default: "tasks_export",
      validate: (name: string) => {
        if (!/^[\w .-]{1,50}$/.test(name)) {
          return "Filename must be 1-50 characters long and can only contain letters, numbers, spaces, dots, hyphens, and underscores.";
        }
        return true;
      },
    });
    const tasks = Task.getAllTasks(true);
    if (tasks.length === 0) {
      ErrorUtil.consoleMessage("No tasks to export.", "warn");
      return;
    }
    const stringified = stringify(tasks, {
      header: true,
      cast: {
        boolean: (value, context) => String(value),
      },
    });
    try {
      fs.writeFileSync(`${filename}.csv`, stringified, "utf-8");
      ErrorUtil.consoleMessage(
        `Tasks exported successfully to ${filename}.csv`,
        "success",
      );
    } catch (error) {
      ErrorUtil.consoleMessage((error as any).message, "error");
    }
  }
  static async import() {
    const filename = await input({
      message: "Enter the filename to import tasks from:",
      default: "tasks_export",
    });
    if (fs.existsSync(`./${filename}.csv`) === false) {
      ErrorUtil.consoleMessage(`File ${filename}.csv does not exist.`, "error");
      return;
    }
    try {
      const readable = fs.readFileSync(`./${filename}.csv`, "utf-8");
      const data: ITask[] = parse(readable, {
        columns: true,
        skip_empty_lines: true,
        cast: (value, context) => {
          if (context.column === "completed") {
            return Boolean(value.toLowerCase());
          } else if (context.column === "id") {
            return Number(value);
          }
          return value;
        },
      });
      DB.insertBulkData(data);
      ErrorUtil.consoleMessage(
        `Tasks imported successfully from ${filename}.csv`,
        "success",
      );
    } catch (error) {
      ErrorUtil.consoleMessage((error as any).message, "error");
    }
  }
  static async download() {
    const baseURL = process.env.BASE_URL;

    const filename = await input({
      message: "Enter the filename to download tasks from:",
      default: "db.json",
    });

    const config: AxiosRequestConfig = {
        baseURL,
        url: filename
    }
    try {
        const res = await axios(config)
        //! We don't need to convert the data, this is just for demonstration of CSV import/export (stringify + parse)
        const stringified = stringify(res.data, {
          header: true,
          cast: {
            boolean: (value, context) => String(value),
          },
        });
        const data: ITask[] = parse(stringified, {
        columns: true,
        cast: (value, context) => {
            if (context.column === "completed") {
                return Boolean(value.toLowerCase());
            } else if (context.column === "id") {
                return Number(value);
            }
            return value;
        }
      });
      DB.insertBulkData(data);
        ErrorUtil.consoleMessage(
          `Tasks downloaded and imported successfully from ${filename}`,
          "success",
        );
    } catch (error) {
        ErrorUtil.consoleMessage((error as any).message, "error");
    }
  }
}
