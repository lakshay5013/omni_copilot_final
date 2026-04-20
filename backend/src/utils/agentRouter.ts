import {
  aiAssistant,
  chartGenerator,
  dataAnalyzer,
  desktopFileReader,
  directoryManager,
  emailComposer,
  emailSender,
  fileAnalyzer,
  fileEditor,
  fileReader,
  fileSearch,
  genericAgent,
  newsFetcher,
  researchAgent,
  translator,
  trendAnalyzer,
  weatherFetcher
} from "../controllers/agentController";
import { ParsedCommand } from "./commandParser";
import { AgentResult } from "../types";

export async function routeToAgent(command: ParsedCommand): Promise<AgentResult> {
  const params = command.params as Record<string, unknown>;

  switch (command.agent) {
    case "file-reader":
      return fileReader(params);
    case "file-editor":
      return fileEditor(params);
    case "file-analyzer":
      return fileAnalyzer(params);
    case "file-search":
      return fileSearch(params);
    case "directory-manager":
      return directoryManager(params);
    case "news-fetcher":
      return newsFetcher(params);
    case "weather-fetcher":
      return weatherFetcher(params);
    case "desktop-file-reader":
      return desktopFileReader(params);
    case "email-composer":
      return emailComposer(params);
    case "email-sender":
      return emailSender(params);
    case "data-analyzer":
      return dataAnalyzer(params);
    case "chart-generator":
      return chartGenerator(params);
    case "translator":
      return translator(params);
    case "trend-analyzer":
      return trendAnalyzer();
    case "research-agent":
      return researchAgent(params);
    case "ai-assistant":
      return aiAssistant(params);
    default:
      return genericAgent(command.agent, params);
  }
}
