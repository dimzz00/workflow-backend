import { EventEmitter } from 'events';

export const pubSub = new EventEmitter();

pubSub.setMaxListeners(100);

export const EXECUTION_UPDATED = 'EXECUTION_UPDATED';
export const STEP_EXECUTION_UPDATED = 'STEP_EXECUTION_UPDATED';

export function publishExecutionUpdate(execution: any): void {
  pubSub.emit(EXECUTION_UPDATED, { [EXECUTION_UPDATED]: execution });
}

export function publishStepExecutionUpdate(stepExecution: any): void {
  pubSub.emit(STEP_EXECUTION_UPDATED, { [STEP_EXECUTION_UPDATED]: stepExecution });
}
