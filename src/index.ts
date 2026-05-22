#!/usr/bin/env node
import { program } from 'commander';
import { scaffold } from './scaffold.js';
import { publish } from './publish.js';

program
    .name('tryfullstack-org')
    .description('FullStack Platform CLI for org challenge publishing')
    .version('1.0.0');

program
    .option('--scaffold', 'Scaffold a new challenge repo in the current directory')
    .option('--publish', 'Publish the current repo as an org challenge')
    .option('--org <slug>', 'Org slug (required with --publish)');

program.parse();

const opts = program.opts();

if (opts.scaffold) {
    scaffold();
} else if (opts.publish) {
    if (!opts.org) {
        console.error('Error: --org <slug> is required with --publish');
        process.exit(1);
    }
    publish(opts.org).catch(err => {
        console.error(`\nError: ${err.message}`);
        process.exit(1);
    });
} else {
    program.help();
}
