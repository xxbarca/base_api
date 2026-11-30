import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOperationLogCreatedIndex1796023382160 implements MigrationInterface {
  name = 'AddOperationLogCreatedIndex1796023382160';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX \`idx_operation_log_created\` ON \`operation_logs\` (\`created_at\`)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`idx_operation_log_created\` ON \`operation_logs\``,
    );
  }
}
