<script lang="ts">
    import { Button } from "$lib/components/ui/button";
    import { Input } from "$lib/components/ui/input";
    import { Label } from "$lib/components/ui/label";
    import { Slider } from "$lib/components/ui/slider";
    import { editorState } from "$lib/stores/editorState.svelte";
    import * as fabric from "fabric";
    import {
        Sun,
        Contrast as ContrastIcon,
        Droplet,
        Focus,
        Palette,
    } from "lucide-svelte";

    let fileInput: HTMLInputElement;
    let opacity = $state(100);
    let brightness = $state(0); // -1 to 1 (we'll convert from 0-200)
    let contrast = $state(0); // -1 to 1
    let saturation = $state(0); // -1 to 1
    let blur = $state(0); // 0 to 1
    let grayscale = $state(false);

    $effect(() => {
        if (
            editorState.activeObject &&
            editorState.activeObject.type === "image"
        ) {
            const img = editorState.activeObject as fabric.Image;
            opacity = (img.opacity || 1) * 100;

            // Read current filter values
            const filters = img.filters || [];
            const brightnessFilter = filters.find(
                (f) => f && "brightness" in f,
            );
            const contrastFilter = filters.find((f) => f && "contrast" in f);
            const saturationFilter = filters.find(
                (f) => f && "saturation" in f,
            );
            const blurFilter = filters.find((f) => f && "blur" in f);
            const grayscaleFilter = filters.find(
                (f) => f && f.type === "Grayscale",
            );

            if (brightnessFilter && "brightness" in brightnessFilter) {
                brightness =
                    ((brightnessFilter.brightness as number) + 1) * 100;
            } else {
                brightness = 100;
            }

            if (contrastFilter && "contrast" in contrastFilter) {
                contrast = ((contrastFilter.contrast as number) + 1) * 100;
            } else {
                contrast = 100;
            }

            if (saturationFilter && "saturation" in saturationFilter) {
                saturation =
                    ((saturationFilter.saturation as number) + 1) * 100;
            } else {
                saturation = 100;
            }

            if (blurFilter && "blur" in blurFilter) {
                blur = (blurFilter.blur as number) * 100;
            } else {
                blur = 0;
            }

            grayscale = !!grayscaleFilter;
        }
    });

    function handleFileUpload(e: Event) {
        const target = e.target as HTMLInputElement;
        if (target.files && target.files[0]) {
            const reader = new FileReader();
            reader.onload = (f) => {
                const data = f.target?.result as string;
                if (data && editorState.canvasInstance) {
                    fabric.Image.fromURL(data).then((img) => {
                        // Scale image to fit reasonable size if too big
                        if (img.width && img.width > 300) {
                            img.scaleToWidth(300);
                        }
                        editorState.canvasInstance?.add(img);
                        editorState.canvasInstance?.centerObject(img);
                        editorState.canvasInstance?.setActiveObject(img);
                        editorState.updateLayers();
                        editorState.saveHistory();
                    });
                }
            };
            reader.readAsDataURL(target.files[0]);
        }
    }

    function triggerUpload() {
        fileInput.click();
    }

    function updateOpacity(val: number) {
        if (editorState.activeObject) {
            editorState.activeObject.set("opacity", val / 100);
            editorState.canvasInstance?.renderAll();
            opacity = val;
        }
    }

    function applyFilters() {
        if (
            editorState.activeObject &&
            editorState.activeObject.type === "image"
        ) {
            const img = editorState.activeObject as fabric.Image;
            const filters: any[] = [];

            // Brightness filter (convert from 0-200 to -1 to 1, where 100 is neutral)
            if (brightness !== 100) {
                filters.push(
                    new fabric.filters.Brightness({
                        brightness: brightness / 100 - 1,
                    }),
                );
            }

            // Contrast filter
            if (contrast !== 100) {
                filters.push(
                    new fabric.filters.Contrast({
                        contrast: contrast / 100 - 1,
                    }),
                );
            }

            // Saturation filter
            if (saturation !== 100) {
                filters.push(
                    new fabric.filters.Saturation({
                        saturation: saturation / 100 - 1,
                    }),
                );
            }

            // Blur filter (convert from 0-100 to 0-1)
            if (blur > 0) {
                filters.push(
                    new fabric.filters.Blur({
                        blur: blur / 100,
                    }),
                );
            }

            // Grayscale filter
            if (grayscale) {
                filters.push(new fabric.filters.Grayscale());
            }

            img.filters = filters;
            img.applyFilters();
            editorState.canvasInstance?.requestRenderAll();
        }
    }

    function updateBrightness(val: number) {
        brightness = val;
        applyFilters();
    }

    function updateContrast(val: number) {
        contrast = val;
        applyFilters();
    }

    function updateSaturation(val: number) {
        saturation = val;
        applyFilters();
    }

    function updateBlur(val: number) {
        blur = val;
        applyFilters();
    }

    function toggleGrayscale() {
        grayscale = !grayscale;
        applyFilters();
    }

    function resetFilters() {
        brightness = 100;
        contrast = 100;
        saturation = 100;
        blur = 0;
        grayscale = false;
        applyFilters();
        editorState.saveHistory();
    }
</script>

<div class="flex flex-col gap-4">
    <div class="flex items-center gap-2">
        <Button onclick={triggerUpload} class="w-full">Upload Image</Button>
        <input
            type="file"
            accept="image/*"
            class="hidden"
            bind:this={fileInput}
            onchange={handleFileUpload}
        />
    </div>

    <div class="text-xs text-muted-foreground text-center">
        Supports JPG, PNG, WEBP
    </div>

    {#if editorState.activeObject && editorState.activeObject.type === "image"}
        <div class="space-y-4 border-t pt-4">
            <div class="flex items-center justify-between">
                <h3 class="text-sm font-semibold">Image Filters</h3>
                <Button variant="outline" size="sm" onclick={resetFilters}>
                    Reset
                </Button>
            </div>

            <!-- Opacity -->
            <div class="space-y-2">
                <div class="flex items-center gap-2">
                    <Droplet class="w-4 h-4" />
                    <Label>Opacity</Label>
                    <span class="ml-auto text-xs text-muted-foreground"
                        >{Math.round(opacity)}%</span
                    >
                </div>
                <Slider
                    type="single"
                    value={opacity}
                    max={100}
                    step={1}
                    onValueChange={updateOpacity}
                />
            </div>

            <!-- Brightness -->
            <div class="space-y-2">
                <div class="flex items-center gap-2">
                    <Sun class="w-4 h-4" />
                    <Label>Brightness</Label>
                    <span class="ml-auto text-xs text-muted-foreground"
                        >{Math.round(brightness)}</span
                    >
                </div>
                <Slider
                    type="single"
                    value={brightness}
                    min={0}
                    max={200}
                    step={1}
                    onValueChange={updateBrightness}
                />
            </div>

            <!-- Contrast -->
            <div class="space-y-2">
                <div class="flex items-center gap-2">
                    <ContrastIcon class="w-4 h-4" />
                    <Label>Contrast</Label>
                    <span class="ml-auto text-xs text-muted-foreground"
                        >{Math.round(contrast)}</span
                    >
                </div>
                <Slider
                    type="single"
                    value={contrast}
                    min={0}
                    max={200}
                    step={1}
                    onValueChange={updateContrast}
                />
            </div>

            <!-- Saturation -->
            <div class="space-y-2">
                <div class="flex items-center gap-2">
                    <Palette class="w-4 h-4" />
                    <Label>Saturation</Label>
                    <span class="ml-auto text-xs text-muted-foreground"
                        >{Math.round(saturation)}</span
                    >
                </div>
                <Slider
                    type="single"
                    value={saturation}
                    min={0}
                    max={200}
                    step={1}
                    onValueChange={updateSaturation}
                />
            </div>

            <!-- Blur -->
            <div class="space-y-2">
                <div class="flex items-center gap-2">
                    <Focus class="w-4 h-4" />
                    <Label>Blur</Label>
                    <span class="ml-auto text-xs text-muted-foreground"
                        >{Math.round(blur)}</span
                    >
                </div>
                <Slider
                    type="single"
                    value={blur}
                    min={0}
                    max={100}
                    step={1}
                    onValueChange={updateBlur}
                />
            </div>

            <!-- Grayscale Toggle -->
            <div class="flex items-center justify-between pt-2 border-t">
                <Label>Grayscale (Black & White)</Label>
                <Button
                    variant={grayscale ? "default" : "outline"}
                    size="sm"
                    onclick={toggleGrayscale}
                >
                    {grayscale ? "ON" : "OFF"}
                </Button>
            </div>
        </div>
    {/if}
</div>
