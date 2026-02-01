import chalk from "chalk";
import ErrorUtil from "./utils/Error.util.js";
import Action from "./action.js";

const command = process.argv[2];
const COMMANDS = [
    'list',
    'add',
    'delete',
    'delete-all',
    'edit',
    'export',
    'import',
    'download',
] as const;

if (command) {
    switch (command) {
        case 'list':
            Action.list();
            break;
        case 'add':
            Action.add();
            break;
        case 'delete':
            Action.delete();
            break;
        case 'delete-all':
            Action.deleteAll();
            break;
        case 'edit':
            // Action.edit();
            break;
        case 'export':
            // Action.export();
            break;
        case 'import':
            // Action.import();
            break;
        case 'download':
            // Action.download();
            break;
        default:
            ErrorUtil.consoleMessage(`Unknown command`, 'error');
    }

} else {
    ErrorUtil.consoleMessage(`You must enter a command.`, 'error');
}