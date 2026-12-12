import {RuleConfigSeverity, type UserConfig} from '@commitlint/types'

import {Conventions} from '../../scripts/git/conventions'

import {CommitlintConventionsPlugin} from './conventions-plugin'

/** Builds the workspace Commitlint user config from project conventions. */
export class CommitlintConfig {
  static create(): UserConfig {
    const conventions = Conventions.load()

    return {
      extends: ['@commitlint/config-conventional'],
      formatter: '@commitlint/format',
      plugins: [CommitlintConventionsPlugin.create(conventions)],
      rules: {
        'type-empty': [RuleConfigSeverity.Error, 'never'],
        'type-enum': [RuleConfigSeverity.Error, 'always', conventions.types],
        'scope-empty': [RuleConfigSeverity.Error, 'never'],
        'subject-case': [RuleConfigSeverity.Disabled],
        'header-max-length': [RuleConfigSeverity.Error, 'always', 200],
        'task-id-scope': [RuleConfigSeverity.Error, 'always'],
        'scope-matches-branch': [RuleConfigSeverity.Error, 'always'],
      },
    }
  }
}
