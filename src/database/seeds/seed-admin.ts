import { EntityManager } from 'typeorm';
import AppDataSource from '@/database/data-source';
import { hashPassword } from '@/common/utils/password.util';
import { AdminUser } from '@/modules/settings/entities/admin-user.entity';
import { AdminUserStore } from '@/modules/settings/entities/admin-user-store.entity';
import { Store } from '@/modules/stores/entities/store.entity';

const DEMO_PASSWORD = 'admin123';

const DEMO_STORE = {
  name: '暖阳烘焙',
  branch: '幸福里店',
  slogan: '新鲜现烤 · 当日制作',
  address: '重庆市渝中区幸福里 12 栋',
  status: 'on' as const,
};

const SUPER_ADMIN = {
  name: '王姐',
  role: '超级管理员',
  phone: '13800000001',
};

const STORE_ADMIN = {
  name: '张师傅',
  role: '门店管理员',
  phone: '13800000002',
};

type AdminSeed = {
  name: string;
  role: string;
  phone: string;
};

async function ensureStore(manager: EntityManager): Promise<Store> {
  const repo = manager.getRepository(Store);

  let store = await repo.findOne({
    where: {
      name: DEMO_STORE.name,
      branch: DEMO_STORE.branch,
    },
    withDeleted: true,
  });

  if (!store) {
    store = repo.create(DEMO_STORE);
    store = await repo.save(store);
    console.log(`created store: ${store.id}`);
  } else if (store.deletedAt) {
    await repo.restore(store.id);
    console.log(`restored store: ${store.id}`);
  } else {
    console.log(`store exists: ${store.id}`);
  }

  return store;
}

async function ensureAdmin(
  manager: EntityManager,
  input: AdminSeed,
): Promise<AdminUser> {
  const repo = manager.getRepository(AdminUser);

  let admin = await repo.findOne({
    where: { phone: input.phone },
    withDeleted: true,
  });

  if (!admin) {
    admin = repo.create({
      ...input,
      passwordHash: hashPassword(DEMO_PASSWORD),
      status: 'on',
    });
    admin = await repo.save(admin);
    console.log(`created admin: ${admin.phone}`);
  } else if (admin.deletedAt) {
    await repo.restore(admin.id);
    console.log(`restored admin: ${admin.phone}`);
  } else {
    console.log(`admin exists: ${admin.phone}`);
  }

  return admin;
}

async function ensureStoreBinding(
  manager: EntityManager,
  admin: AdminUser,
  store: Store,
): Promise<AdminUserStore> {
  const repo = manager.getRepository(AdminUserStore);

  let link = await repo.findOne({
    where: {
      adminId: admin.id,
      storeId: store.id,
    },
    withDeleted: true,
  });

  if (!link) {
    link = repo.create({
      adminId: admin.id,
      storeId: store.id,
      isPrimary: true,
    });
    link = await repo.save(link);
    console.log(`created binding: ${admin.phone} -> ${store.name}`);
  } else if (link.deletedAt) {
    await repo.restore(link.id);
    console.log(`restored binding: ${admin.phone} -> ${store.name}`);
  } else {
    if (!link.isPrimary) {
      link.isPrimary = true;
      link = await repo.save(link);
    }
    console.log(`binding exists: ${admin.phone} -> ${store.name}`);
  }

  return link;
}

async function main(): Promise<void> {
  const dataSource = await AppDataSource.initialize();

  try {
    await dataSource.transaction(async (manager) => {
      const store = await ensureStore(manager);

      const superAdmin = await ensureAdmin(manager, SUPER_ADMIN);
      const storeAdmin = await ensureAdmin(manager, STORE_ADMIN);

      const binding = await ensureStoreBinding(manager, storeAdmin, store);

      console.log('--- seed result ---');
      console.log(`store: ${store.id} ${store.name}/${store.branch}`);
      console.log(`super admin: ${superAdmin.id} ${superAdmin.phone}`);
      console.log(`store admin: ${storeAdmin.id} ${storeAdmin.phone}`);
      console.log(
        `binding: ${binding.adminId} -> ${binding.storeId}, primary=${binding.isPrimary}`,
      );
    });
  } finally {
    await dataSource.destroy();
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
