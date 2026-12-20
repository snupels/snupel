import type { Metadata } from "next";
import { PortalPage } from "@/components/PortalPage";

export const metadata: Metadata = { title: "스포츠 이벤트", description: "강원에서 열리는 스포츠 대회와 체험 행사의 일정과 공식 참가 안내를 확인하세요." };

export default function EventsPage() {
  return <PortalPage page="events" />;
}
