/** One topic icon (logo) per LLM & agents lesson, shown on the topic page cards. */
import {
  Activity, Archive, ArrowLeftRight, ArrowRight, AudioLines, BookOpen, Boxes, Brain, Building2, Cable, ClipboardCheck, Coins,
  Columns3, Database, Dices, Factory, Filter, FlaskConical, Footprints, Gauge, GitCompare, GitPullRequest, GraduationCap,
  Hammer, History, Image, Images, Layers, Lightbulb, Link2, ListChecks, ListOrdered, Lock, Magnet, MessageSquareText,
  Minimize2, MousePointerClick, Network, Orbit, Package, PenLine, Plug, Puzzle, RefreshCcw, RotateCw, Scale, ScanEye,
  Scissors, Search, Server, Shield, Sparkles, SquareSplitHorizontal, Tags, Target, ThumbsUp, Users, Wand2, Workflow, Wrench,
  Bot, Cloud, Cpu, Eye, MessagesSquare, PanelsTopLeft, UserCheck,
  type LucideIcon,
} from 'lucide-react';

export const LESSON_ICONS: Record<string, LucideIcon> = {
  'llm-what-is-a-language-model': MessageSquareText, 'llm-tokenization': Scissors, 'llm-tokenizer-comparison': Columns3,
  'llm-token-embeddings': Boxes, 'llm-rope': RotateCw, 'llm-self-attention': ScanEye, 'llm-multi-head-attention': Layers,
  'llm-transformer-block': Package, 'llm-encoder-decoder': ArrowLeftRight, 'llm-next-token': ArrowRight, 'llm-decoding': Dices,
  'llm-inference-prefill-decode': Gauge, 'llm-embedding-space': Orbit, 'llm-semantic-search': Search,
  'llm-contrastive-training': Magnet, 'llm-embedding-from-scratch': Hammer, 'llm-bi-cross-colbert': Scale,
  'llm-retrieval-metrics': Target, 'llm-text-classification': Tags, 'llm-pretraining': BookOpen, 'llm-sft': GraduationCap,
  'llm-finetune-bert': Wrench, 'llm-lora': Puzzle, 'llm-qlora': Minimize2, 'llm-rlhf': ThumbsUp, 'llm-dpo': GitCompare,
  'llm-distillation': FlaskConical, 'llm-synthetic-data': Factory, 'llm-grpo-reasoning': Brain, 'llm-prompt-engineering': PenLine,
  'llm-few-shot': ListOrdered, 'llm-chain-prompting': Link2, 'llm-reasoning': Lightbulb, 'llm-dspy': Wand2,
  'llm-chunking': SquareSplitHorizontal, 'llm-vector-index': Database, 'llm-retrieval-reranking': Filter,
  'llm-rag-pipeline': Workflow, 'llm-advanced-rag': Sparkles, 'llm-agentic-graph-rag': Network, 'llm-rag-evaluation': ClipboardCheck,
  'llm-vision-transformer': Image, 'llm-audio-transformer': AudioLines, 'llm-clip': Images, 'llm-agent-loop': RefreshCcw,
  'llm-tool-calling': Wrench, 'llm-react': Footprints, 'llm-agent-memory': Archive, 'llm-multi-agent': Users, 'llm-mcp-a2a': Plug,
  'llm-agent-evaluation': ListChecks, 'llm-durable-agents': History, 'llm-computer-use': MousePointerClick,
  'llm-context-engineering': Layers, 'llm-harness-engineering': Cable, 'llm-guardrails': Shield, 'llm-evals': ClipboardCheck,
  'llm-serving': Server, 'llm-cost-latency': Coins, 'llm-observability': Activity, 'llm-security': Lock,
  'llm-system-design': Building2, 'llm-evals-in-ci': GitPullRequest,
  'azure-openai': Cloud,
  'azure-ai-search': Search,
  'foundry-agent-service': Bot,
  'azure-compute': Cpu,
  'azure-data': Database,
  'azure-messaging': MessagesSquare,
  'azure-security': Shield,
  'azure-observability': Activity,
  'enterprise-agent': Building2,
  'how-an-llm-works': MessageSquareText,
  'the-context-window': PanelsTopLeft,
  'embeddings-and-rag': Orbit,
  'agent-loop': RefreshCcw,
  'tool-calling': Wrench,
  'multi-agent': Users,
  'mcp-architecture': Plug,
  'mcp-lifecycle': RotateCw,
  'mcp-primitives': Boxes,
  'memory-types': Archive,
  'memory-pipeline': Workflow,
  'react-planning': Footprints,
  'reflection-routing': GitCompare,
  'guardrails-hitl': UserCheck,
  'he-harness-architecture': Cable,
  'he-context-and-instruction-design': PenLine,
  'he-verification-loops': ListChecks,
  'he-state-continuity-and-memory': History,
  'he-autonomous-loops-and-supervisors': Eye,
};

export function LessonIcon({ slug }: { slug: string }) {
  const Icon = LESSON_ICONS[slug];
  if (!Icon) return null;
  return <span className="lsn-lesson-icon" aria-hidden="true"><Icon size={22} strokeWidth={1.8} /></span>;
}
