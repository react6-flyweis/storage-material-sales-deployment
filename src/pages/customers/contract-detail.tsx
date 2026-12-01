import { useMemo } from "react";
import axios from "axios";
import { ArrowLeft, Download, FileSignature, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useNavigate, useParams } from "react-router";
import {
  useLeadAgreementQuery,
  useLeadDetailQuery,
} from "@/modules/leads/leads.hooks";
import UploadAgreementDialog from "@/components/leads/upload-agreement-dialog";
import ContractSignatureCard from "@/components/leads/contract/contract-signature-card";
import { getApiErrorMessage } from "@/lib/api-error";
import { getCleanEmail, getCustomerFullName } from "@/lib/chat-source";

function ContractDetailSkeleton() {
  return (
    <div className="p-5 space-y-6">
      <div className="flex items-center justify-between mb-4">
        <div className="h-10 w-24 bg-slate-200 animate-pulse rounded-lg" />
        <div className="h-10 w-44 bg-slate-200 animate-pulse rounded-lg" />
      </div>
      <div className="h-32 bg-slate-100 animate-pulse rounded-lg" />
      <div className="h-96 bg-slate-100 animate-pulse rounded-lg" />
    </div>
  );
}

export default function ContractDetail() {
  const navigate = useNavigate();
  const { leadId, id } = useParams<{ leadId?: string; id?: string }>();
  const actualLeadId = leadId || id;

  const {
    data: response,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useLeadAgreementQuery(actualLeadId);
  // Only needed to prefill the signer in the send form.
  const { data: leadResponse } = useLeadDetailQuery(actualLeadId);

  const agreementData = response?.success ? response.data : undefined;
  const agreement = agreementData?.agreement;
  const signature = agreementData?.signature;
  const documentUrl = agreement?.url || signature?.signedPdfUrl || "";

  const customer = leadResponse?.success
    ? leadResponse.data.customer
    : undefined;
  const customerDefaults = useMemo(
    () => ({
      signerName: getCustomerFullName(customer),
      signerEmail: getCleanEmail(customer?.email),
    }),
    [customer],
  );

  if (isLoading) {
    return <ContractDetailSkeleton />;
  }

  const isForbidden =
    axios.isAxiosError(error) && error.response?.status === 403;

  return (
    <div
      data-tour="contract-detail-view"
      className="p-5 flex flex-col gap-4 min-h-[calc(100vh-4rem)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 shrink-0">
        <Button
          onClick={() => navigate(-1)}
          className="gap-2 bg-blue-600 hover:bg-blue-700 text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        {agreementData && (
          <div className="text-right">
            <p className="text-sm font-semibold text-slate-800">
              {agreementData.projectName || "Agreement"}
            </p>
            {agreementData.jobId && (
              <p className="text-xs text-slate-500">
                Job ID: {agreementData.jobId}
              </p>
            )}
          </div>
        )}
      </div>

      {isError || !agreementData || !actualLeadId ? (
        <Card className="border border-dashed shadow-sm">
          <CardContent className="p-12 flex flex-col items-center text-center gap-4">
            <div className="p-4 bg-red-50 text-red-500 rounded-2xl">
              <ShieldAlert className="h-10 w-10" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-800">
                {isForbidden
                  ? "You don't have access to this agreement"
                  : "Couldn't load the agreement"}
              </h2>
              <p className="text-sm text-slate-500 max-w-md">
                {isForbidden
                  ? "Only the sales rep assigned to this lead can view or send its contract."
                  : getApiErrorMessage(
                      error,
                      response?.message || "Please try again.",
                    )}
              </p>
            </div>
            {!isForbidden && (
              <Button
                variant="outline"
                onClick={() => refetch()}
                disabled={isRefetching}
              >
                Try again
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {signature && (
            <ContractSignatureCard
              leadId={actualLeadId}
              signature={signature}
              customerDefaults={customerDefaults}
              isRefreshing={isRefetching}
              onRefresh={() => refetch()}
            />
          )}

          {documentUrl ? (
            <div className="flex flex-col flex-1 min-h-[70vh] bg-white rounded-lg border shadow-sm overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b px-4 py-2.5">
                <p className="text-sm font-medium text-slate-700 truncate">
                  {agreement?.name ||
                    agreement?.fileName ||
                    signature?.documentName ||
                    "Signed agreement"}
                </p>
                <Button variant="secondary" size="sm" className="gap-2" asChild>
                  <a href={documentUrl} target="_blank" rel="noreferrer">
                    <Download className="h-4 w-4" />
                    Download
                  </a>
                </Button>
              </div>
              <iframe
                src={documentUrl}
                className="w-full flex-1 border-0"
                title="Agreement PDF"
              />
            </div>
          ) : (
            <Card className="border border-dashed shadow-sm">
              <CardContent className="p-10 bg-white">
                <div className="flex flex-col items-center justify-center text-center gap-4">
                  <div className="p-4 bg-amber-50 text-amber-500 rounded-2xl">
                    <FileSignature className="h-10 w-10" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-lg font-semibold text-slate-800">
                      No signed agreement yet
                    </h2>
                    <p className="text-sm text-slate-500 max-w-md mx-auto">
                      {signature
                        ? "The signed PDF appears here once everyone has signed in DocuSign. If the customer signed outside DocuSign, upload the signed copy instead."
                        : "Upload the signed agreement for this project."}
                    </p>
                  </div>
                  <UploadAgreementDialog
                    leadId={actualLeadId}
                    onSuccess={refetch}
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
