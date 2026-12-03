"use client";

import React from "react";
import {
  ImageCompressorTool,
  ImageResizerTool,
  ImageFormatConverterTool,
  ImageCropperTool,
  ColorGradingTool,
  WatermarkCreatorTool,
  BulkImageProcessorTool,
  ImageMetadataRemoverTool,
} from "@/modules/image-editing-studio/ImageToolsSuite";
import {
  PdfMergerTool,
  PdfSplitterTool,
  ImageToPdfTool,
  PdfToImageTool,
  PdfToTextTool,
  PdfPageOrganizerTool,
} from "@/modules/pdf-document-studio/PdfToolsSuite";
import {
  WordCounterTool,
  TextCaseConverterTool,
  DuplicateTextRemoverTool,
  PasswordGeneratorTool,
  QrCodeGeneratorTool,
  CsvCleanerTool,
  BulkFileRenamerTool,
  UnitConverterTool,
} from "@/modules/productivity-studio/ProductivityToolsSuite";
import {
  KeywordExtractorTool,
  KeywordDensityCheckerTool,
  MetaTagGeneratorTool,
  YoutubeTitleGeneratorTool,
  HashtagGeneratorTool,
  ViralHookGeneratorTool,
} from "@/modules/seo-content-studio/SeoToolsSuite";
import {
  BulkEmailDraftsTool,
  EmailValidatorTool,
  DuplicateEmailRemoverTool,
  FollowUpGeneratorTool,
} from "@/modules/client-outreach-studio/OutreachToolsSuite";
import {
  ProposalGeneratorTool,
  InvoiceGeneratorTool,
  QuotationGeneratorTool,
  ContractBuilderTool,
  ServicePricingCalculatorTool,
  ProfitCalculatorTool,
  PortfolioBuilderTool,
} from "@/modules/freelancer-business-studio/FreelancerToolsSuite";
import {
  AiImageGeneratorTool,
  BulkImageGeneratorTool,
  AiVoiceoverTool,
  PromptEnhancerTool,
} from "@/modules/ai-creative-studio/AiCreativeToolsSuite";
import {
  EngagementCalculatorTool,
  UniversalVideoDownloaderTool,
  VideoFrameExtractorTool,
  SubtitleEditorTool,
} from "@/modules/social-media-studio/SocialMediaToolsSuite";

const TOOL_MAP: Record<string, React.ComponentType> = {
  // AI Creative Studio
  "ai-image-generator": AiImageGeneratorTool,
  "bulk-image-generator": BulkImageGeneratorTool,
  "ai-voiceover": AiVoiceoverTool,
  "prompt-enhancer": PromptEnhancerTool,
  // Image Studio
  "image-compressor": ImageCompressorTool,
  "image-resizer": ImageResizerTool,
  "image-format-converter": ImageFormatConverterTool,
  "image-cropper": ImageCropperTool,
  "color-grading": ColorGradingTool,
  "watermark-creator": WatermarkCreatorTool,
  "bulk-image-processor": BulkImageProcessorTool,
  "image-metadata-remover": ImageMetadataRemoverTool,
  // PDF Studio
  "pdf-merger": PdfMergerTool,
  "pdf-splitter": PdfSplitterTool,
  "image-to-pdf": ImageToPdfTool,
  "pdf-to-image": PdfToImageTool,
  "pdf-to-text": PdfToTextTool,
  "pdf-page-organizer": PdfPageOrganizerTool,
  // Productivity Studio
  "word-counter": WordCounterTool,
  "text-case-converter": TextCaseConverterTool,
  "duplicate-text-remover": DuplicateTextRemoverTool,
  "password-generator": PasswordGeneratorTool,
  "qr-code-generator": QrCodeGeneratorTool,
  "csv-cleaner": CsvCleanerTool,
  "bulk-file-renamer": BulkFileRenamerTool,
  "unit-converter": UnitConverterTool,
  // SEO Studio
  "keyword-extractor": KeywordExtractorTool,
  "keyword-density-checker": KeywordDensityCheckerTool,
  "meta-tag-generator": MetaTagGeneratorTool,
  "youtube-title-generator": YoutubeTitleGeneratorTool,
  "hashtag-generator": HashtagGeneratorTool,
  "viral-hook-generator": ViralHookGeneratorTool,
  // Outreach Studio
  "bulk-email-drafts": BulkEmailDraftsTool,
  "email-validator": EmailValidatorTool,
  "duplicate-email-remover": DuplicateEmailRemoverTool,
  "follow-up-generator": FollowUpGeneratorTool,
  // Freelancer Business Studio
  "proposal-generator": ProposalGeneratorTool,
  "invoice-generator": InvoiceGeneratorTool,
  "quotation-generator": QuotationGeneratorTool,
  "contract-builder": ContractBuilderTool,
  "service-pricing-calculator": ServicePricingCalculatorTool,
  "profit-calculator": ProfitCalculatorTool,
  "portfolio-builder": PortfolioBuilderTool,
  // Social & Media Studio
  "engagement-calculator": EngagementCalculatorTool,
  "universal-video-downloader": UniversalVideoDownloaderTool,
  "video-frame-extractor": VideoFrameExtractorTool,
  "subtitle-editor": SubtitleEditorTool,
};

export function ToolRenderer({ slug }: { slug: string }) {
  const Component = TOOL_MAP[slug];
  if (!Component) {
    return (
      <div className="rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Tool workspace not found for &ldquo;{slug}&rdquo;.
      </div>
    );
  }
  return <Component />;
}
