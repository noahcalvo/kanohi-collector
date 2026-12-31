import { WhileLoading } from "../components/createScreen";
import { HomePlaceholder } from "../components/HomePlaceholder";
import { PageHeader } from "../components/PageHeader";

export default function HomeLoading() {
  return (
    <WhileLoading>
      <PageHeader title="Kanohi Collector" />
      <HomePlaceholder />
    </WhileLoading>
  );
}
