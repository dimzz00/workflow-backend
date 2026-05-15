import gql from 'graphql-tag';

export const typeDefs = gql`
  enum WorkflowStatus {
    draft
    active
    inactive
  }

  enum ExecutionStatus {
    pending
    running
    completed
    failed
    cancelled
  }

  enum StepStatus {
    pending
    running
    completed
    failed
    skipped
  }

  enum TriggerType {
    manual
    scheduled
    webhook
  }

  type Workflow {
    id: ID!
    tenantId: String!
    name: String!
    description: String
    status: WorkflowStatus!
    version: Int!
    config: JSON!
    createdById: String!
    createdAt: String!
    updatedAt: String!
    steps: [WorkflowStep!]
    versions: [WorkflowVersion!]
    executions(limit: Int): [Execution!]
  }

  type WorkflowStep {
    id: ID!
    workflowId: String!
    type: String!
    label: String!
    config: JSON!
    position: Position!
    dependencies: [String!]!
    metadata: JSON
    createdAt: String!
    updatedAt: String!
  }

  type Position {
    x: Float!
    y: Float!
  }

  type WorkflowVersion {
    id: ID!
    workflowId: String!
    version: Int!
    snapshot: JSON!
    createdBy: String!
    createdAt: String!
  }

  type Execution {
    id: ID!
    workflowId: String!
    tenantId: String!
    status: ExecutionStatus!
    triggerType: TriggerType!
    input: JSON!
    output: JSON
    error: String
    startedAt: String
    completedAt: String
    durationMs: Int
    retryOf: String
    createdById: String!
    createdAt: String!
    updatedAt: String!
    workflow: Workflow
    stepExecutions: [StepExecution!]
    logs: [ExecutionLog!]
  }

  type StepExecution {
    id: ID!
    executionId: String!
    stepId: String!
    status: StepStatus!
    input: JSON
    output: JSON
    error: String
    attempt: Int!
    maxAttempts: Int!
    startedAt: String
    completedAt: String
    durationMs: Int
    step: WorkflowStep
  }

  type ExecutionLog {
    id: ID!
    executionId: String!
    stepId: String
    level: String!
    message: String!
    metadata: JSON
    timestamp: String!
  }

  type ApiKey {
    id: ID!
    name: String!
    prefix: String!
    lastUsedAt: String
    expiresAt: String
    isActive: Boolean!
    createdAt: String!
  }

  type CreateApiKeyResult {
    id: ID!
    name: String!
    prefix: String!
    key: String!
    expiresAt: String
    isActive: Boolean!
    createdAt: String!
  }

  type PaginatedWorkflows {
    data: [WorkflowSummary!]!
    total: Int!
    page: Int!
    limit: Int!
    totalPages: Int!
  }

  type WorkflowSummary {
    id: ID!
    name: String!
    description: String
    status: WorkflowStatus!
    version: Int!
    createdAt: String!
    updatedAt: String!
    stepCount: Int!
    executionCount: Int!
  }

  type PaginatedExecutions {
    data: [Execution!]!
    total: Int!
    page: Int!
    limit: Int!
    totalPages: Int!
  }

  scalar JSON

  type Query {
    workflows(status: WorkflowStatus, page: Int, limit: Int): PaginatedWorkflows!
    workflow(id: ID!): Workflow
    executions(workflowId: String, status: ExecutionStatus, page: Int, limit: Int): PaginatedExecutions!
    execution(id: ID!): Execution
    stepExecutions(executionId: ID!): [StepExecution!]
    executionLogs(executionId: ID!): [ExecutionLog!]
    workflowVersions(workflowId: ID!): [WorkflowVersion!]
    workflowVersion(workflowId: ID!, versionId: ID!): WorkflowVersion
    apiKeys: [ApiKey!]
  }

  type Mutation {
    createWorkflow(name: String!, description: String, config: JSON): Workflow!
    updateWorkflow(id: ID!, name: String, description: String, status: WorkflowStatus, config: JSON): Workflow!
    deleteWorkflow(id: ID!): Boolean!
    activateWorkflow(id: ID!): Workflow!
    deactivateWorkflow(id: ID!): Workflow!

    addStep(workflowId: ID!, type: String!, label: String!, config: JSON, position: PositionInput, dependencies: [String!], metadata: JSON): WorkflowStep!
    updateStep(workflowId: ID!, stepId: ID!, type: String, label: String, config: JSON, position: PositionInput, dependencies: [String!], metadata: JSON): WorkflowStep!
    deleteStep(workflowId: ID!, stepId: ID!): Boolean!
    reorderSteps(workflowId: ID!, steps: [StepOrderInput!]!): [WorkflowStep!]!

    createWorkflowVersion(workflowId: ID!): WorkflowVersion!
    restoreWorkflowVersion(workflowId: ID!, versionId: ID!): Workflow!

    triggerExecution(workflowId: ID!, triggerType: TriggerType, input: JSON): Execution!
    cancelExecution(id: ID!): Execution!
    retryExecution(executionId: ID!): Execution!

    createApiKey(name: String!, expiresInDays: Int): CreateApiKeyResult!
    deleteApiKey(id: ID!): Boolean!
  }

  input PositionInput {
    x: Float!
    y: Float!
  }

  input StepOrderInput {
    id: ID!
    dependencies: [String!]!
  }

  type Subscription {
    executionUpdated(executionId: ID!): Execution!
    stepExecutionUpdated(executionId: ID!, stepId: ID): StepExecution!
  }
`;
