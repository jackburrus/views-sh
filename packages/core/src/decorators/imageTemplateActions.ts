import type { ViewsClient } from '../client/types.ts'
import { analyzeImage, type AnalyzeImageParams, type AnalyzeImageResult } from '../actions/imageToTemplate/index.ts'

export function imageTemplateActions(client: ViewsClient) {
  return {
    analyzeImage: (params: AnalyzeImageParams): Promise<AnalyzeImageResult> =>
      analyzeImage(
        { platform: client.platform, provider: client.provider },
        params,
      ),
  }
}
