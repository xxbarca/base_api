import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitAuthSchema1796022492466 implements MigrationInterface {
  name = 'InitAuthSchema1796022492466';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`stores\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`name\` varchar(80) NOT NULL, \`branch\` varchar(80) NOT NULL, \`slogan\` varchar(120) NOT NULL DEFAULT '', \`address\` varchar(255) NOT NULL DEFAULT '', \`distance\` varchar(30) NOT NULL DEFAULT '-', \`rating\` decimal(2,1) NOT NULL DEFAULT '5.0', \`monthly_sales\` int NOT NULL DEFAULT '0', \`delivery_fee\` decimal(10,2) NOT NULL DEFAULT '0.00', \`delivery_minutes\` int NOT NULL DEFAULT '40', \`free_delivery_threshold\` decimal(10,2) NOT NULL DEFAULT '30.00', \`pickup_minutes\` int NOT NULL DEFAULT '20', \`pack_fee\` decimal(10,2) NOT NULL DEFAULT '0.00', \`member_discount\` varchar(50) NOT NULL DEFAULT '', \`member_discount_rate\` decimal(5,2) NOT NULL DEFAULT '0.00', \`banner_tag\` varchar(80) NOT NULL DEFAULT '', \`banner_title\` varchar(120) NOT NULL DEFAULT '', \`banner_desc\` varchar(255) NOT NULL DEFAULT '', \`banner_btn\` varchar(80) NOT NULL DEFAULT '', \`banner_on\` tinyint NOT NULL DEFAULT 1, \`punch_title\` varchar(120) NOT NULL DEFAULT '', \`punch_sub\` varchar(255) NOT NULL DEFAULT '', \`punch_on\` tinyint NOT NULL DEFAULT 1, \`status\` varchar(12) NOT NULL DEFAULT 'on', UNIQUE INDEX \`uk_store_branch\` (\`name\`, \`branch\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`login_logs\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`admin_id\` varchar(36) NULL, \`ip\` varchar(60) NOT NULL DEFAULT '', \`device\` varchar(120) NOT NULL DEFAULT '', \`result\` varchar(80) NOT NULL DEFAULT '成功', \`success\` tinyint NOT NULL DEFAULT 1, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`admin_users\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`name\` varchar(60) NOT NULL, \`role\` varchar(30) NOT NULL DEFAULT '门店管理员', \`phone\` varchar(30) NOT NULL, \`password_hash\` varchar(255) NOT NULL, \`last_login_at\` datetime NULL, \`status\` varchar(12) NOT NULL DEFAULT 'on', \`failed_attempts\` int NOT NULL DEFAULT '0', \`locked_until\` datetime NULL, \`token_version\` int NOT NULL DEFAULT '1', UNIQUE INDEX \`IDX_20a2fcf0babe951edc2bec30c0\` (\`phone\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`admin_user_stores\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`admin_id\` varchar(36) NOT NULL, \`store_id\` varchar(36) NOT NULL, \`is_primary\` tinyint NOT NULL DEFAULT 0, INDEX \`idx_admin_store_admin\` (\`admin_id\`), UNIQUE INDEX \`uk_admin_store\` (\`admin_id\`, \`store_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`operation_logs\` (\`id\` varchar(36) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deleted_at\` datetime(6) NULL, \`admin_id\` varchar(36) NOT NULL, \`admin_name\` varchar(80) NOT NULL DEFAULT '', \`role\` varchar(30) NOT NULL DEFAULT '', \`action\` varchar(120) NOT NULL, \`resource\` varchar(40) NOT NULL DEFAULT '', \`method\` varchar(10) NOT NULL, \`path\` varchar(255) NOT NULL, \`store_id\` varchar(36) NULL, \`store_name\` varchar(80) NOT NULL DEFAULT '', \`ip\` varchar(60) NOT NULL DEFAULT '', \`device\` varchar(200) NOT NULL DEFAULT '', \`status_code\` int NOT NULL DEFAULT '200', \`success\` tinyint NOT NULL DEFAULT 1, \`detail\` text NULL, INDEX \`idx_operation_log_store\` (\`store_id\`), INDEX \`idx_operation_log_admin\` (\`admin_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`admin_user_stores\` ADD CONSTRAINT \`FK_758b621efe6d3a9fd47bae986c1\` FOREIGN KEY (\`admin_id\`) REFERENCES \`admin_users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`admin_user_stores\` ADD CONSTRAINT \`FK_cb9af2a2b1ce312cf584c6cd09d\` FOREIGN KEY (\`store_id\`) REFERENCES \`stores\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`admin_user_stores\` DROP FOREIGN KEY \`FK_cb9af2a2b1ce312cf584c6cd09d\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`admin_user_stores\` DROP FOREIGN KEY \`FK_758b621efe6d3a9fd47bae986c1\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_operation_log_admin\` ON \`operation_logs\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_operation_log_store\` ON \`operation_logs\``,
    );
    await queryRunner.query(`DROP TABLE \`operation_logs\``);
    await queryRunner.query(
      `DROP INDEX \`uk_admin_store\` ON \`admin_user_stores\``,
    );
    await queryRunner.query(
      `DROP INDEX \`idx_admin_store_admin\` ON \`admin_user_stores\``,
    );
    await queryRunner.query(`DROP TABLE \`admin_user_stores\``);
    await queryRunner.query(
      `DROP INDEX \`IDX_20a2fcf0babe951edc2bec30c0\` ON \`admin_users\``,
    );
    await queryRunner.query(`DROP TABLE \`admin_users\``);
    await queryRunner.query(`DROP TABLE \`login_logs\``);
    await queryRunner.query(`DROP INDEX \`uk_store_branch\` ON \`stores\``);
    await queryRunner.query(`DROP TABLE \`stores\``);
  }
}
