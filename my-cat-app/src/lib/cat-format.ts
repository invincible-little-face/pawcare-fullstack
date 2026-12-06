import type { Cat, CatSex } from '@/lib/types';

const sexLabels: Record<CatSex, string> = {
  male: '男孩',
  female: '女孩',
  unknown: '性别未知',
};

export function formatSex(sex: CatSex) {
  return sexLabels[sex];
}

export function formatAge(birthDate: string | null) {
  if (!birthDate) {
    return '年龄未知';
  }

  const birth = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(birth.getTime())) {
    return '年龄未知';
  }

  const now = new Date();
  let months =
    (now.getFullYear() - birth.getFullYear()) * 12 +
    now.getMonth() -
    birth.getMonth();

  if (now.getDate() < birth.getDate()) {
    months -= 1;
  }
  months = Math.max(0, months);

  if (months < 12) {
    return `${months} 个月`;
  }

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  return remainingMonths
    ? `${years} 岁 ${remainingMonths} 个月`
    : `${years} 岁`;
}

export function formatCatSubtitle(cat: Cat) {
  const age = formatAge(cat.birthDate);
  const sex = formatSex(cat.sex);
  return `${age} · ${sex}`;
}
