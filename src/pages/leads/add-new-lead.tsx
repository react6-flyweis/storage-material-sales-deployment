import { useState, useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router";
import { z } from "zod";
import CustomerSelector from "@/components/customers/customer-selector";
import Counter from "@/components/counter-input";
import SuccessDialog from "@/components/success-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/api-error";
import { useCreateLeadMutation, useLeadDetailQuery, useUpdateLeadMutation } from "@/modules/leads/leads.hooks";

import BusinessUnitSelector from "@/components/business-unit-selector";
import BuildingTypeSelector from "@/components/building-type-selector";
import InstallAddressFields from "@/components/common/install-address-fields";
import { buildLocationString, normalizeStateCode, parseLocationFallback } from "@/lib/address";
import { getCleanEmail, getCleanPhone, isPlaceholderName } from "@/lib/chat-source";

const requiredNumber = (message: string) => z.number().min(0, message);

const priorityValues = ["Low", "Medium", "High"] as const;

const addNewLeadSchema = z.object({
  customerId: z.string().trim().min(1, "Customer is required"),
  projectName: z.string().trim().min(1, "Project name is required"),
  businessUnit: z.string().optional(),
  addressLine1: z.string().trim().min(1, "Street address is required"),
  city: z.string().trim().min(1, "City is required"),
  state: z.string().trim().min(1, "State is required"),
  postalCode: z.string().trim().min(1, "ZIP / postal code is required"),
  estimatedValue: z.string().trim(),
  priority: z.enum(priorityValues),
  roofStyle: z.enum(["gable", "arch"]),
  buildingType: z.string().trim().min(1, "Building type is required"),
  width: requiredNumber("Width is required"),
  length: requiredNumber("Length is required"),
  height: requiredNumber("Height is required"),
  doors: requiredNumber("Doors are required"),
  windows: requiredNumber("Windows are required"),
  insulation: requiredNumber("Insulation is required"),
  notes: z.string().trim(),
  // Customer name + contact (edit mode only). First name is checked on submit in edit mode.
  firstName: z.string().trim().max(60, "Too long"),
  lastName: z.string().trim().max(60, "Too long"),
  email: z
    .string()
    .trim()
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Please enter a valid email"),
  countryCode: z.string().trim(),
  phone: z.string().trim(),
});

type AddNewLeadFormValues = z.infer<typeof addNewLeadSchema>;

const defaultValues: AddNewLeadFormValues = {
  customerId: "",
  projectName: "",
  businessUnit: "",
  addressLine1: "",
  city: "",
  state: "",
  postalCode: "",
  estimatedValue: "",
  priority: "Medium",
  roofStyle: "gable",
  buildingType: "",
  width: 0,
  length: 0,
  height: 0,
  doors: 0,
  windows: 0,
  insulation: 0,
  notes: "",
  firstName: "",
  lastName: "",
  email: "",
  countryCode: "+1",
  phone: "",
};

export default function AddNewLead() {
  const navigate = useNavigate();
  const { leadId } = useParams<{ leadId: string }>();
  const isEditMode = Boolean(leadId);

  const [showSuccess, setShowSuccess] = useState(false);
  const createLeadMutation = useCreateLeadMutation();
  const updateLeadMutation = useUpdateLeadMutation();
  const { data: response, isLoading: isLoadingLead } = useLeadDetailQuery(leadId, isEditMode);
  const detail = response?.success ? response.data : undefined;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { isSubmitting, errors },
  } = useForm<AddNewLeadFormValues>({
    defaultValues,
    resolver: zodResolver(addNewLeadSchema),
  });

  useEffect(() => {
    if (isEditMode && detail) {
      const lead = detail.lead;
      const fallbackParsed = parseLocationFallback(lead?.location);
      const line1 = lead?.installAddress?.line1 || fallbackParsed.line1;
      const city = lead?.installAddress?.city || lead?.city || fallbackParsed.city;
      const state =
        normalizeStateCode(lead?.installAddress?.state) ||
        normalizeStateCode(lead?.state) ||
        normalizeStateCode(fallbackParsed.state);
      const postalCode = lead?.installAddress?.postalCode || lead?.pincode || fallbackParsed.postalCode;

      reset({
        customerId: lead.customerId || "",
        projectName: lead.projectName || "",
        businessUnit: lead.businessUnit || "",
        addressLine1: line1 || "",
        city: city || "",
        state: state || "",
        postalCode: postalCode || "",
        estimatedValue: lead.quoteValue ? lead.quoteValue.toString() : "",
        priority: lead.priority || "Medium",
        roofStyle: lead.roofStyle === "Arch" ? "arch" : "gable",
        buildingType: lead.buildingType || "",
        width: lead.width || 0,
        length: lead.length || 0,
        height: lead.height || 0,
        doors: lead.numDoors || 0,
        windows: lead.numWindows || 0,
        insulation: lead.numInsulation || 0,
        notes: lead.notes || "",
        // Never prefill legacy Messenger placeholder name / contact values.
        firstName: isPlaceholderName(detail.customer?.firstName)
          ? ""
          : (detail.customer?.firstName ?? ""),
        lastName: detail.customer?.lastName ?? "",
        email: getCleanEmail(detail.customer?.email),
        countryCode: getCleanPhone(detail.customer?.phone)?.countryCode || "+1",
        phone: getCleanPhone(detail.customer?.phone)?.number || "",
      });
    }
  }, [isEditMode, detail, reset]);

  const onSubmit = async (values: AddNewLeadFormValues) => {
    if (isEditMode && !values.firstName) {
      setError("firstName", { message: "First name is required" });
      return;
    }

    const compiledLocation = buildLocationString({
      line1: values.addressLine1,
      city: values.city,
      state: values.state,
      postalCode: values.postalCode,
    });

    const payload = {
      customerId: values.customerId,
      projectName: values.projectName,
      businessUnit: values.businessUnit ? values.businessUnit.trim().toLowerCase() : null,
      location: compiledLocation,
      city: values.city.trim(),
      state: values.state.trim(),
      pincode: values.postalCode.trim(),
      installAddress: {
        companyName: "",
        line1: values.addressLine1.trim(),
        line2: "",
        city: values.city.trim(),
        state: values.state.trim(),
        postalCode: values.postalCode.trim(),
        country: "US",
        lines: [],
      },
      buildingType: values.buildingType,
      source: "manual",
      quoteValue: values.estimatedValue
        ? Number.parseInt(values.estimatedValue, 10)
        : 0,
      roofStyle: values.roofStyle === "arch" ? "Arch" : "Gable",
      width: values.width,
      length: values.length,
      height: values.height,
      doors: values.doors,
      windows: values.windows,
      insulation: values.insulation,
      notes: values.notes.trim() || undefined,
      leadStatus: detail?.lead.lifecycleStatus || "initial_contact",
      // Contact is only editable on edit; blank values leave the saved contact unchanged.
      ...(isEditMode
        ? {
            firstName: values.firstName,
            // "" clears the last name.
            lastName: values.lastName,
            email: values.email,
            phone: values.phone,
            countryCode: values.countryCode,
          }
        : {}),
    };

    try {
      if (isEditMode && leadId) {
        await updateLeadMutation.mutateAsync({ leadId, payload });
      } else {
        await createLeadMutation.mutateAsync(payload);
        reset(defaultValues);
      }
      setShowSuccess(true);
    } catch (error) {
      console.error(isEditMode ? "Update lead failed:" : "Create lead failed:", error);
      const errorMessage =
        getApiErrorMessage(error) ||
        `An error occurred while ${isEditMode ? "updating" : "creating"} the lead.`;
      if (/firstName/i.test(errorMessage)) {
        setError("firstName", { message: "First name is required" });
      } else {
        setError("root", { message: errorMessage });
      }
    }
  };

  const handleSuccessClose = () => {
    setShowSuccess(false);
    if (isEditMode && leadId) {
      navigate(`/leads/${leadId}`, { replace: true });
    } else {
      navigate("/leads");
    }
  };

  if (isEditMode && isLoadingLead) {
    return (
      <div className="p-6">
        <p className="text-gray-600 animate-pulse">Loading lead details...</p>
      </div>
    );
  }

  const onInvalid = (fieldErrors: typeof errors) => {
    console.warn("Form validation blocked submission:", fieldErrors);
    const firstErrorMessage = Object.values(fieldErrors).find(
      (err) => err && typeof err === "object" && "message" in err && err.message
    );
    if (firstErrorMessage && "message" in firstErrorMessage) {
      setError("root", {
        message: `Please resolve form errors: ${firstErrorMessage.message}`,
      });
    }
  };

  const submitting = isSubmitting || createLeadMutation.isPending || updateLeadMutation.isPending;

  return (
    <form
      className="p-6 w-full min-h-0"
      data-tour="add-lead-form"
      onSubmit={handleSubmit(onSubmit, onInvalid)}
    >
      <div className="mb-6 flex items-start justify-between">
        <div className="flex items-start gap-4">
          <Button type="button" onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft />
            <span>Back</span>
          </Button>

          <div>
            <h1 className="text-2xl font-semibold">
              {isEditMode ? "Edit Lead" : "Add New Lead"}
            </h1>
            <p className="text-sm text-gray-600">
              {isEditMode
                ? "Update the lead record details in your pipeline"
                : "Create a new lead record and assign it to your pipeline"}
            </p>
          </div>
        </div>

        <Button type="submit" className="rounded-sm" disabled={submitting}>
          {submitting ? "Saving..." : isEditMode ? "Save Changes" : "Save Lead"}
        </Button>
      </div>

      {errors.root?.message ? (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errors.root.message}
        </div>
      ) : null}

      <FieldGroup className="rounded-lg bg-white p-5 shadow">
        <Field className="md:w-1/2" data-invalid={Boolean(errors.customerId)}>
          <FieldLabel htmlFor="customerId">
            Select Customer <span className="text-red-500">*</span>
          </FieldLabel>
          <Controller
            control={control}
            name="customerId"
            render={({ field }) => (
              <CustomerSelector
                value={field.value}
                onValueChange={(customer) => field.onChange(customer?.id || "")}
                disabled={isEditMode}
              />
            )}
          />
          {errors.customerId?.message ? (
            <FieldError errors={[errors.customerId]} />
          ) : null}
        </Field>

        {isEditMode ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field data-invalid={Boolean(errors.firstName)}>
              <FieldLabel htmlFor="firstName">
                Customer First Name <span className="text-red-500">*</span>
              </FieldLabel>
              <Input id="firstName" placeholder="First name" {...register("firstName")} />
              {errors.firstName?.message ? <FieldError errors={[errors.firstName]} /> : null}
            </Field>
            <Field data-invalid={Boolean(errors.lastName)}>
              <FieldLabel htmlFor="lastName">Customer Last Name</FieldLabel>
              <Input id="lastName" placeholder="Optional" {...register("lastName")} />
              {errors.lastName?.message ? <FieldError errors={[errors.lastName]} /> : null}
            </Field>
            <Field data-invalid={Boolean(errors.email)}>
              <FieldLabel htmlFor="email">Customer Email</FieldLabel>
              <Input id="email" type="email" placeholder="No email" {...register("email")} />
              {errors.email?.message ? <FieldError errors={[errors.email]} /> : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="phone">Customer Phone</FieldLabel>
              <div className="flex gap-2">
                <Controller
                  control={control}
                  name="countryCode"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="w-[100px] shrink-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="+1">+1</SelectItem>
                        <SelectItem value="+44">+44</SelectItem>
                        <SelectItem value="+91">+91</SelectItem>
                        <SelectItem value="+61">+61</SelectItem>
                        <SelectItem value="+86">+86</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                <Input id="phone" type="tel" placeholder="No phone" className="flex-1" {...register("phone")} />
              </div>
            </Field>
          </div>
        ) : null}

        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field className="md:col-span-2" data-invalid={Boolean(errors.projectName)}>
              <FieldLabel htmlFor="projectName">
                Project Name <span className="text-red-500">*</span>
              </FieldLabel>
              <Input
                id="projectName"
                type="text"
                placeholder="Enter project name"
                {...register("projectName")}
              />
              {errors.projectName?.message ? (
                <FieldError errors={[errors.projectName]} />
              ) : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="businessUnit">Business Unit</FieldLabel>
              <Controller
                control={control}
                name="businessUnit"
                render={({ field }) => (
                  <BusinessUnitSelector
                    id="businessUnit"
                    value={field.value}
                    onChange={field.onChange}
                    includeClear
                    clearLabel="Not set"
                    placeholder="Select Business Unit"
                    triggerClassName="w-full bg-white"
                  />
                )}
              />
            </Field>
            <div className="md:col-span-2">
              <InstallAddressFields
                values={{
                  line1: watch("addressLine1") || "",
                  city: watch("city") || "",
                  state: watch("state") || "",
                  postalCode: watch("postalCode") || "",
                }}
                onChange={(field, val) => {
                  if (field === "line1") setValue("addressLine1", val, { shouldValidate: true });
                  else if (field === "city") setValue("city", val, { shouldValidate: true });
                  else if (field === "state") setValue("state", val, { shouldValidate: true });
                  else if (field === "postalCode") setValue("postalCode", val, { shouldValidate: true });
                }}
                errors={{
                  line1: errors.addressLine1?.message,
                  city: errors.city?.message,
                  state: errors.state?.message,
                  postalCode: errors.postalCode?.message,
                }}
                disabled={submitting}
                idPrefix="add-lead-addr"
              />
            </div>
            <Field>
              <FieldLabel htmlFor="estimatedValue">Estimated Value</FieldLabel>
              <Input
                id="estimatedValue"
                type="text"
                placeholder="Enter Estimated Value"
                {...register("estimatedValue")}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="priority">Priority</FieldLabel>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="priority" className="w-full">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low">Low Priority</SelectItem>
                      <SelectItem value="Medium">Medium Priority</SelectItem>
                      <SelectItem value="High">High Priority</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <Field className="space-y-2 md:col-span-2">
              <FieldLabel htmlFor="notes">Notes</FieldLabel>
              <Textarea
                id="notes"
                placeholder="Add any additional notes about this lead"
                rows={3}
                {...register("notes")}
              />
            </Field>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Project Specification</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field>
                <FieldLabel htmlFor="width">Width (ft/m)</FieldLabel>
                <Controller
                  control={control}
                  name="width"
                  render={({ field }) => (
                    <Counter
                      id="width"
                      value={field.value}
                      onChange={(value) => field.onChange(Math.max(0, value))}
                    />
                  )}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="length">Length (ft/m)</FieldLabel>
                <Controller
                  control={control}
                  name="length"
                  render={({ field }) => (
                    <Counter
                      id="length"
                      value={field.value}
                      onChange={(value) => field.onChange(Math.max(0, value))}
                    />
                  )}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="height">Height (ft/m)</FieldLabel>
                <Controller
                  control={control}
                  name="height"
                  render={({ field }) => (
                    <Counter
                      id="height"
                      value={field.value}
                      onChange={(value) => field.onChange(Math.max(0, value))}
                    />
                  )}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <Field>
                <FieldLabel htmlFor="roofStyle">Roof Style</FieldLabel>
                <Controller
                  control={control}
                  name="roofStyle"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="roofStyle" className="w-full">
                        <SelectValue placeholder="Select Roof Style" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gable">Gable</SelectItem>
                        <SelectItem value="arch">Arch</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              <Field data-invalid={Boolean(errors.buildingType)}>
                <FieldLabel htmlFor="buildingType">
                  Building Type <span className="text-red-500">*</span>
                </FieldLabel>
                <Controller
                  control={control}
                  name="buildingType"
                  render={({ field }) => (
                    <BuildingTypeSelector
                      id="buildingType"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Select Building Type"
                    />
                  )}
                />
                {errors.buildingType && (
                  <FieldError errors={[errors.buildingType]} />
                )}
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field>
                <FieldLabel htmlFor="doors">Doors</FieldLabel>
                <Controller
                  control={control}
                  name="doors"
                  render={({ field }) => (
                    <Counter
                      id="doors"
                      value={field.value}
                      onChange={(value) => field.onChange(Math.max(0, value))}
                    />
                  )}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="windows">Windows</FieldLabel>
                <Controller
                  control={control}
                  name="windows"
                  render={({ field }) => (
                    <Counter
                      id="windows"
                      value={field.value}
                      onChange={(value) => field.onChange(Math.max(0, value))}
                    />
                  )}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="insulation">Insulation</FieldLabel>
                <Controller
                  control={control}
                  name="insulation"
                  render={({ field }) => (
                    <Counter
                      id="insulation"
                      value={field.value}
                      onChange={(value) => field.onChange(Math.max(0, value))}
                    />
                  )}
                />
              </Field>
            </div>
          </div>
        </div>
      </FieldGroup>

      <SuccessDialog
        open={showSuccess}
        onClose={handleSuccessClose}
        title={isEditMode ? "Lead Updated Successfully!" : "Lead Added Successfully!"}
      />
    </form>
  );
}
