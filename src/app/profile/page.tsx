import { ProfilePageView } from "@/components/ProfilePageView";

export const metadata = {
  title: "个人主页 | Residency Lab 驻留实验室",
  description: "管理个人资料，查看收藏的驻留项目和申请截止日期。",
};

export default function ProfilePage() {
  return <ProfilePageView locale="zh" />;
}
