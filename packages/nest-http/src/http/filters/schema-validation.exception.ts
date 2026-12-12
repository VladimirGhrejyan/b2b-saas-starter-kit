export class SchemaValidationException extends Error {
  readonly issues: readonly unknown[]

  constructor(issues: readonly unknown[]) {
    super('Validation failed')
    this.name = 'SchemaValidationException'
    this.issues = issues
  }
}
