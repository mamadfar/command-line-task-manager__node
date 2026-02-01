
import {input, confirm, select} from '@inquirer/prompts'

import DB from "./db.js";
import Task from "./task.js";
import ErrorUtil from "./utils/Error.util.js";

export default class Action {
    static list() {
        const tasks = Task.getAllTasks(true);
        if (tasks.length) {
            console.table(tasks);
        } else {
            ErrorUtil.consoleMessage('No tasks found.', 'warn');
        }
    }
    static async add() {
        const title = await input({
            message: 'Enter task title:',
            validate: (title: string) => {
                if (title.length < 3) {
                    return 'Title must be at least 3 characters long.';
                }
                return true;
            }
        })
        const completed = await confirm({
            message: 'Is the task completed?',
            default: false
        })
        try {
            const task = new Task(title, completed);
            task.save();
            ErrorUtil.consoleMessage(`Task "${title}" added successfully with ID ${task.id}.`, 'success');
        } catch (error) {
            ErrorUtil.consoleMessage((error as any).message, 'error');
        }
    }
    
    static async delete() {
        const tasks = Task.getAllTasks(true);
        
        const answer = await select({
            message: 'Select a task to delete:',
            choices: tasks.map(task => ({
                name: `[#${task.id}] ${task.title} (Completed: ${task.completed})`,
                value: Number(task.id)
            }))
        })
        
        try {
            DB.deleteTaskById(answer);
            ErrorUtil.consoleMessage(`Task with ID ${answer} deleted successfully.`, 'success');
        } catch (error) {
            ErrorUtil.consoleMessage((error as any).message, 'error');
        }
    }

    static async deleteAll() {
        const answer = await confirm({
            message: 'Are you sure you want to delete all tasks?',
            default: false
        })

        if (answer) {
            try {
                DB.resetDB();
                ErrorUtil.consoleMessage('All tasks have been deleted successfully.', 'success');
            } catch (error) {
                ErrorUtil.consoleMessage((error as any).message, 'error');
            }
        } else {
            ErrorUtil.consoleMessage('Operation cancelled. No tasks were deleted.', 'warn');
        }
    }
}