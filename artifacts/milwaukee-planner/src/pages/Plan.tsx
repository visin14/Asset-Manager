import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { useCreateTrip, getListTripsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, ArrowRight, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  days: z.number().min(1).max(14),
  budget: z.enum(["budget", "moderate", "luxury"]),
  travelers: z.number().min(1),
  groupType: z.enum(["solo", "couple", "family", "friends"]),
  interests: z.array(z.string()).min(1, "Select at least one interest."),
  transportation: z.enum(["walking", "car", "transit", "bike"]),
  pace: z.enum(["relaxed", "balanced", "packed"]),
  foodPreferences: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const INTERESTS = [
  "History", "Museums", "Food", "Coffee", "Nature", 
  "Photography", "Adventure", "Architecture", "Shopping", 
  "Nightlife", "Sports", "Art"
];

const STEPS = [
  { id: "basics", title: "The Basics" },
  { id: "style", title: "Travel Style" },
  { id: "interests", title: "Interests & Food" }
];

export default function Plan() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(0);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      days: 3,
      budget: "moderate",
      travelers: 2,
      groupType: "couple",
      interests: [],
      transportation: "car",
      pace: "balanced",
      foodPreferences: "",
    },
  });

  const createTrip = useCreateTrip();

  const onSubmit = (data: FormValues) => {
    createTrip.mutate(
      { data },
      {
        onSuccess: (newTrip) => {
          queryClient.invalidateQueries({ queryKey: getListTripsQueryKey() });
          setLocation(`/trips/${newTrip.id}`);
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to create trip. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const nextStep = async () => {
    let fieldsToValidate: any[] = [];
    if (currentStep === 0) fieldsToValidate = ["name", "days", "travelers", "groupType"];
    if (currentStep === 1) fieldsToValidate = ["budget", "transportation", "pace"];

    const isStepValid = await form.trigger(fieldsToValidate as any);
    if (isStepValid) {
      setCurrentStep((prev) => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 0));

  return (
    <div className="container max-w-3xl mx-auto py-12 px-4">
      <div className="mb-8">
        <h1 className="text-4xl font-serif font-bold text-center mb-2">Design Your Experience</h1>
        <p className="text-muted-foreground text-center text-lg">Tell us how you like to travel, and we'll handle the rest.</p>
      </div>

      {/* Progress Bar */}
      <div className="flex justify-between items-center mb-8 relative">
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-muted -z-10 rounded-full" />
        <div 
          className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-primary -z-10 rounded-full transition-all duration-300"
          style={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }}
        />
        {STEPS.map((step, index) => (
          <div key={step.id} className="flex flex-col items-center bg-background px-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${
              index <= currentStep ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}>
              {index + 1}
            </div>
            <span className="text-xs mt-2 font-medium hidden sm:block">{step.title}</span>
          </div>
        ))}
      </div>

      <Card className="border-none shadow-lg">
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  {/* Step 1: Basics */}
                  {currentStep === 0 && (
                    <div className="space-y-6">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-base font-serif">Trip Name</FormLabel>
                            <FormControl>
                              <Input placeholder="e.g., Summer Weekend in MKE" className="h-12" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <FormField
                          control={form.control}
                          name="days"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-base font-serif">Duration: {field.value} days</FormLabel>
                              <FormControl>
                                <Slider
                                  min={1}
                                  max={14}
                                  step={1}
                                  value={[field.value]}
                                  onValueChange={(vals) => field.onChange(vals[0])}
                                  className="py-4"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="travelers"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-base font-serif">Number of Travelers</FormLabel>
                              <FormControl>
                                <Input type="number" min={1} className="h-12" {...field} onChange={e => field.onChange(Number(e.target.value))} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="groupType"
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel className="text-base font-serif">Who are you traveling with?</FormLabel>
                            <FormControl>
                              <RadioGroup
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                className="grid grid-cols-2 gap-4"
                              >
                                {["solo", "couple", "family", "friends"].map((type) => (
                                  <FormItem key={type} className="flex items-center space-x-3 space-y-0 border rounded-lg p-4 cursor-pointer hover:bg-muted/50 transition-colors [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/5">
                                    <FormControl>
                                      <RadioGroupItem value={type} />
                                    </FormControl>
                                    <FormLabel className="font-normal capitalize cursor-pointer">
                                      {type}
                                    </FormLabel>
                                  </FormItem>
                                ))}
                              </RadioGroup>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  {/* Step 2: Style */}
                  {currentStep === 1 && (
                    <div className="space-y-8">
                      <FormField
                        control={form.control}
                        name="budget"
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel className="text-base font-serif">Budget Level</FormLabel>
                            <FormControl>
                              <RadioGroup
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                className="grid grid-cols-1 sm:grid-cols-3 gap-4"
                              >
                                {[
                                  { id: "budget", label: "Budget", desc: "Wallet-friendly" },
                                  { id: "moderate", label: "Moderate", desc: "Balanced comfort" },
                                  { id: "luxury", label: "Luxury", desc: "Premium experience" }
                                ].map((item) => (
                                  <FormItem key={item.id} className="flex flex-col items-center justify-center space-y-2 border rounded-lg p-6 cursor-pointer hover:bg-muted/50 transition-colors [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/5">
                                    <FormControl>
                                      <RadioGroupItem value={item.id} className="sr-only" />
                                    </FormControl>
                                    <FormLabel className="font-serif font-bold text-lg cursor-pointer">
                                      {item.label}
                                    </FormLabel>
                                    <span className="text-xs text-muted-foreground">{item.desc}</span>
                                  </FormItem>
                                ))}
                              </RadioGroup>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="pace"
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel className="text-base font-serif">Itinerary Pace</FormLabel>
                            <FormControl>
                              <RadioGroup
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                className="grid grid-cols-1 sm:grid-cols-3 gap-4"
                              >
                                {[
                                  { id: "relaxed", label: "Relaxed", desc: "Plenty of downtime" },
                                  { id: "balanced", label: "Balanced", desc: "A good mix" },
                                  { id: "packed", label: "Packed", desc: "See it all" }
                                ].map((item) => (
                                  <FormItem key={item.id} className="flex flex-col items-start space-x-3 space-y-0 border rounded-lg p-4 cursor-pointer hover:bg-muted/50 transition-colors [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/5">
                                    <div className="flex items-center gap-3">
                                      <FormControl>
                                        <RadioGroupItem value={item.id} />
                                      </FormControl>
                                      <div>
                                        <FormLabel className="font-medium capitalize cursor-pointer block">
                                          {item.label}
                                        </FormLabel>
                                        <span className="text-xs text-muted-foreground">{item.desc}</span>
                                      </div>
                                    </div>
                                  </FormItem>
                                ))}
                              </RadioGroup>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="transportation"
                        render={({ field }) => (
                          <FormItem className="space-y-3">
                            <FormLabel className="text-base font-serif">How will you get around?</FormLabel>
                            <FormControl>
                              <RadioGroup
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                className="grid grid-cols-2 gap-4"
                              >
                                {["walking", "car", "transit", "bike"].map((type) => (
                                  <FormItem key={type} className="flex items-center space-x-3 space-y-0 border rounded-lg p-4 cursor-pointer hover:bg-muted/50 transition-colors [&:has([data-state=checked])]:border-primary [&:has([data-state=checked])]:bg-primary/5">
                                    <FormControl>
                                      <RadioGroupItem value={type} />
                                    </FormControl>
                                    <FormLabel className="font-normal capitalize cursor-pointer">
                                      {type}
                                    </FormLabel>
                                  </FormItem>
                                ))}
                              </RadioGroup>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  {/* Step 3: Interests */}
                  {currentStep === 2 && (
                    <div className="space-y-8">
                      <FormField
                        control={form.control}
                        name="interests"
                        render={() => (
                          <FormItem>
                            <div className="mb-4">
                              <FormLabel className="text-base font-serif">What are you interested in?</FormLabel>
                              <FormDescription>Select all that apply.</FormDescription>
                            </div>
                            <div className="flex flex-wrap gap-3">
                              {INTERESTS.map((interest) => (
                                <FormField
                                  key={interest}
                                  control={form.control}
                                  name="interests"
                                  render={({ field }) => {
                                    return (
                                      <FormItem
                                        key={interest}
                                        className="flex flex-row items-start space-x-3 space-y-0"
                                      >
                                        <FormControl>
                                          <Checkbox
                                            checked={field.value?.includes(interest)}
                                            onCheckedChange={(checked) => {
                                              return checked
                                                ? field.onChange([...field.value, interest])
                                                : field.onChange(
                                                    field.value?.filter(
                                                      (value) => value !== interest
                                                    )
                                                  )
                                            }}
                                            className="sr-only"
                                          />
                                        </FormControl>
                                        <FormLabel className={`cursor-pointer px-4 py-2 rounded-full border transition-all ${
                                          field.value?.includes(interest) 
                                            ? "bg-primary text-primary-foreground border-primary" 
                                            : "bg-background hover:bg-muted"
                                        }`}>
                                          {interest}
                                        </FormLabel>
                                      </FormItem>
                                    )
                                  }}
                                />
                              ))}
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="foodPreferences"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-base font-serif">Food Preferences & Allergies</FormLabel>
                            <FormDescription>Any dietary restrictions or specific cravings?</FormDescription>
                            <FormControl>
                              <Input placeholder="e.g., Vegetarian, loves craft beer..." className="h-12" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              <div className="flex justify-between pt-6 border-t mt-8">
                {currentStep > 0 ? (
                  <Button type="button" variant="outline" onClick={prevStep} size="lg">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                  </Button>
                ) : (
                  <div></div>
                )}
                
                {currentStep < STEPS.length - 1 ? (
                  <Button type="button" onClick={nextStep} size="lg" className="bg-primary hover:bg-primary/90">
                    Next <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button type="submit" size="lg" disabled={createTrip.isPending} className="bg-primary hover:bg-primary/90 font-serif">
                    {createTrip.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Crafting Trip...
                      </>
                    ) : (
                      "Generate Itinerary"
                    )}
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
