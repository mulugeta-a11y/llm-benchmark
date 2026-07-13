import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModelDetail } from "@/components/model-detail";
import { getModel, models } from "@/lib/data";

interface Props {
  params: { id: string };
}

export function generateStaticParams() {
  return models.map((m) => ({ id: m.id }));
}

export function generateMetadata({ params }: Props): Metadata {
  const model = getModel(params.id);
  if (!model) return { title: "Model not found" };
  return {
    title: model.name,
    description: `${model.name} by ${model.developer}: tool calling, reliability, speed, cost and deployment details.`,
  };
}

export default function ModelPage({ params }: Props) {
  const model = getModel(params.id);
  if (!model) notFound();
  return (
    <div className="container py-10">
      <ModelDetail model={model} />
    </div>
  );
}
