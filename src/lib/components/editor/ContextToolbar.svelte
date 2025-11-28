<script lang="ts">
    import { Button } from "$lib/components/ui/button";
    import { Input } from "$lib/components/ui/input";
    import { Label } from "$lib/components/ui/label";
    import { Slider } from "$lib/components/ui/slider";
    import {
        Select,
        SelectContent,
        SelectItem,
        SelectTrigger,
    } from "$lib/components/ui/select";
    import { editorState } from "$lib/stores/editorState.svelte";
    import {
        Type,
        Palette,
        Scaling,
        Trash2,
        Layers,
        Copy,
        ArrowUp,
        ArrowDown,
        X,
        SlidersHorizontal,
    } from "lucide-svelte";
    import * as fabric from "fabric";

    // State for properties
    let textValue = $state("");
    let fontSize = $state(40);
    let opacity = $state(100);
    let fillColor = $state("#000000");
    let backgroundColor = $state("transparent");
    let fontFamily = $state("sans-serif");
    let stickerColor = $state("#000000");

    // Image filter states
    let brightness = $state(100);
    let contrast = $state(100);
    let saturation = $state(100);
    let blur = $state(0);

    // Default fonts
    let availableFonts = $state([
        { name: "Sans Serif", value: "sans-serif" },
        { name: "Serif", value: "serif" },
        { name: "Monospace", value: "monospace" },
        { name: "Roboto", value: "Roboto" },
        { name: "Open Sans", value: "Open Sans" },
        { name: "Lato", value: "Lato" },
        { name: "Montserrat", value: "Montserrat" },
    ]);

    // Sync state with active object
    $effect(() => {
        if (editorState.activeObject) {
            opacity = (editorState.activeObject.opacity || 1) * 100;

            if (
                editorState.activeObject.type === "i-text" ||
                editorState.activeObject.type === "text"
            ) {
                const obj = editorState.activeObject as fabric.IText;
                textValue = obj.text || "";
                fontSize = obj.fontSize || 40;
                fillColor = (obj.fill as string) || "#000000";
                backgroundColor =
                    (obj.backgroundColor as string) || "transparent";
                fontFamily = obj.fontFamily || "sans-serif";
            } else if (editorState.activeObject.type === "group") {
                // Sticker
                // @ts-ignore
                const objects = editorState.activeObject.getObjects();
                if (objects.length > 0) {
                    stickerColor = (objects[0].fill as string) || "#000000";
                }
            } else if (editorState.activeObject.type === "image") {
                // Image - read filter values
                const img = editorState.activeObject as fabric.Image;
                const filters = img.filters || [];
                const brightnessFilter = filters.find(
                    (f) => f && "brightness" in f,
                );
                const contrastFilter = filters.find(
                    (f) => f && "contrast" in f,
                );
                const saturationFilter = filters.find(
                    (f) => f && "saturation" in f,
                );
                const blurFilter = filters.find((f) => f && "blur" in f);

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
            } else {
                // Other objects
                stickerColor =
                    (editorState.activeObject.fill as string) || "#000000";
            }
        }
    });

    // Property Updates
    function updateText(e: Event) {
        const val = (e.target as HTMLInputElement).value;
        if (
            editorState.activeObject &&
            (editorState.activeObject.type === "i-text" ||
                editorState.activeObject.type === "text")
        ) {
            // @ts-ignore
            editorState.activeObject.set("text", val);
            editorState.canvasInstance?.renderAll();
            textValue = val;
            editorState.updateLayers();
        }
    }

    function updateFontSize(e: Event) {
        const val = parseInt((e.target as HTMLInputElement).value);
        if (
            editorState.activeObject &&
            (editorState.activeObject.type === "i-text" ||
                editorState.activeObject.type === "text")
        ) {
            editorState.activeObject.set("fontSize", val);
            editorState.canvasInstance?.renderAll();
            fontSize = val;
        }
    }

    function updateOpacity(val: number) {
        if (editorState.activeObject) {
            editorState.activeObject.set("opacity", val / 100);
            editorState.canvasInstance?.renderAll();
            opacity = val;
        }
    }

    function updateFillColor(e: Event) {
        const val = (e.target as HTMLInputElement).value;
        if (editorState.activeObject) {
            editorState.activeObject.set("fill", val);
            editorState.canvasInstance?.renderAll();
            fillColor = val;
        }
    }

    function updateBackgroundColor(e: Event) {
        const val = (e.target as HTMLInputElement).value;
        if (editorState.activeObject) {
            editorState.activeObject.set("backgroundColor", val);
            editorState.canvasInstance?.renderAll();
            backgroundColor = val;
        }
    }

    function updateStickerColor(e: Event) {
        const val = (e.target as HTMLInputElement).value;
        stickerColor = val;
        if (editorState.activeObject) {
            editorState.activeObject.set("fill", val);
            if (editorState.activeObject.type === "group") {
                // @ts-ignore
                editorState.activeObject.getObjects().forEach((child) => {
                    child.set({ fill: val, stroke: val });
                });
            }
            editorState.canvasInstance?.renderAll();
        }
    }

    function updateFontFamily(val: string) {
        if (editorState.activeObject) {
            if (!["sans-serif", "serif", "monospace"].includes(val)) {
                loadWebFont(val);
            }
            editorState.activeObject.set("fontFamily", val);
            editorState.canvasInstance?.renderAll();
            fontFamily = val;
        }
    }

    function loadWebFont(fontName: string) {
        const linkId = `font-${fontName.replace(/\s+/g, "-").toLowerCase()}`;
        if (!document.getElementById(linkId)) {
            const link = document.createElement("link");
            link.id = linkId;
            link.href = `https://fonts.googleapis.com/css2?family=${fontName.replace(/\s+/g, "+")}&display=swap`;
            link.rel = "stylesheet";
            document.head.appendChild(link);
            link.onload = () => {
                editorState.canvasInstance?.renderAll();
            };
        }
    }

    function deleteObject() {
        if (editorState.canvasInstance && editorState.activeObject) {
            editorState.canvasInstance.remove(editorState.activeObject);
            editorState.canvasInstance.renderAll();
            editorState.updateLayers();
            editorState.activeObject = null;
        }
    }

    function deselect() {
        if (editorState.canvasInstance) {
            editorState.canvasInstance.discardActiveObject();
            editorState.canvasInstance.renderAll();
            editorState.activeObject = null;
        }
    }

    function openMobileTool(tool: string) {
        editorState.selectedTool = tool;
    }

    // Image filter functions
    function applyImageFilters() {
        if (
            editorState.activeObject &&
            editorState.activeObject.type === "image"
        ) {
            const img = editorState.activeObject as fabric.Image;
            const filters: any[] = [];

            if (brightness !== 100) {
                filters.push(
                    new fabric.filters.Brightness({
                        brightness: brightness / 100 - 1,
                    }),
                );
            }

            if (contrast !== 100) {
                filters.push(
                    new fabric.filters.Contrast({
                        contrast: contrast / 100 - 1,
                    }),
                );
            }

            if (saturation !== 100) {
                filters.push(
                    new fabric.filters.Saturation({
                        saturation: saturation / 100 - 1,
                    }),
                );
            }

            if (blur > 0) {
                filters.push(
                    new fabric.filters.Blur({
                        blur: blur / 100,
                    }),
                );
            }

            img.filters = filters;
            img.applyFilters();
            editorState.canvasInstance?.requestRenderAll();
        }
    }

    function updateBrightness(val: number) {
        brightness = val;
        applyImageFilters();
    }

    function updateContrast(val: number) {
        contrast = val;
        applyImageFilters();
    }

    function updateSaturation(val: number) {
        saturation = val;
        applyImageFilters();
    }

    function updateBlur(val: number) {
        blur = val;
        applyImageFilters();
    }
</script>

{#if editorState.activeObject}
    <!-- Desktop Toolbar (Top) -->
    <div
        class="hidden md:flex h-12 border-b bg-white items-center px-4 gap-4 overflow-x-auto shrink-0 z-10"
    >
        {#if editorState.activeObject.type === "i-text" || editorState.activeObject.type === "text"}
            <div class="flex items-center gap-2 min-w-[150px]">
                <Select
                    type="single"
                    value={fontFamily}
                    onValueChange={updateFontFamily}
                >
                    <SelectTrigger class="h-8 w-full text-xs">
                        <span
                            >{availableFonts.find((f) => f.value === fontFamily)
                                ?.name || fontFamily}</span
                        >
                    </SelectTrigger>
                    <SelectContent>
                        {#each availableFonts as font}
                            <SelectItem value={font.value} class="text-xs"
                                >{font.name}</SelectItem
                            >
                        {/each}
                    </SelectContent>
                </Select>
            </div>
            <div class="flex items-center gap-2 w-20">
                <Input
                    type="number"
                    value={fontSize}
                    oninput={updateFontSize}
                    class="h-8 text-xs"
                />
            </div>
            <div class="flex items-center gap-2">
                <div
                    class="w-6 h-6 rounded border overflow-hidden relative cursor-pointer"
                    title="Text Color"
                >
                    <input
                        type="color"
                        value={fillColor}
                        oninput={updateFillColor}
                        class="absolute -top-2 -left-2 w-10 h-10 p-0 cursor-pointer"
                    />
                </div>
            </div>
            <div class="flex items-center gap-2">
                <div
                    class="w-6 h-6 rounded border overflow-hidden relative cursor-pointer bg-gray-100"
                    title="Background Color"
                >
                    <input
                        type="color"
                        value={backgroundColor === "transparent"
                            ? "#ffffff"
                            : backgroundColor}
                        oninput={updateBackgroundColor}
                        class="absolute -top-2 -left-2 w-10 h-10 p-0 cursor-pointer"
                    />
                </div>
                {#if backgroundColor !== "transparent"}
                    <Button
                        variant="ghost"
                        size="icon"
                        class="h-6 w-6"
                        onclick={() =>
                            updateBackgroundColor({
                                target: { value: "" },
                            } as unknown as Event)}
                    >
                        <X class="w-3 h-3" />
                    </Button>
                {/if}
            </div>
        {:else if editorState.activeObject.type === "group" || editorState.activeObject.type === "path"}
            <div class="flex items-center gap-2">
                <div
                    class="w-6 h-6 rounded border overflow-hidden relative cursor-pointer"
                    title="Color"
                >
                    <input
                        type="color"
                        value={stickerColor}
                        oninput={updateStickerColor}
                        class="absolute -top-2 -left-2 w-10 h-10 p-0 cursor-pointer"
                    />
                </div>
            </div>
        {/if}

        {#if editorState.activeObject.type === "image"}
            <!-- Image Filter Controls -->
            <div class="flex items-center gap-3">
                <div class="flex items-center gap-2 w-28">
                    <span class="text-xs text-muted-foreground">Bright</span>
                    <Slider
                        type="single"
                        value={brightness}
                        min={0}
                        max={200}
                        step={1}
                        onValueChange={updateBrightness}
                        class="flex-1"
                    />
                </div>
                <div class="flex items-center gap-2 w-28">
                    <span class="text-xs text-muted-foreground">Contrast</span>
                    <Slider
                        type="single"
                        value={contrast}
                        min={0}
                        max={200}
                        step={1}
                        onValueChange={updateContrast}
                        class="flex-1"
                    />
                </div>
                <div class="flex items-center gap-2 w-28">
                    <span class="text-xs text-muted-foreground">Sat</span>
                    <Slider
                        type="single"
                        value={saturation}
                        min={0}
                        max={200}
                        step={1}
                        onValueChange={updateSaturation}
                        class="flex-1"
                    />
                </div>
                <div class="flex items-center gap-2 w-28">
                    <span class="text-xs text-muted-foreground">Blur</span>
                    <Slider
                        type="single"
                        value={blur}
                        min={0}
                        max={100}
                        step={1}
                        onValueChange={updateBlur}
                        class="flex-1"
                    />
                </div>
            </div>
        {/if}

        <div class="w-px h-6 bg-gray-200 mx-2"></div>

        <div class="flex items-center gap-2 w-32">
            <span class="text-xs text-muted-foreground">Opacity</span>
            <Slider
                type="single"
                value={opacity}
                max={100}
                step={1}
                onValueChange={updateOpacity}
                class="flex-1"
            />
        </div>

        <div class="flex-1"></div>

        <Button
            variant="ghost"
            size="icon"
            class="h-8 w-8 text-red-500"
            onclick={deleteObject}
        >
            <Trash2 class="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" class="h-8 w-8" onclick={deselect}>
            <X class="w-4 h-4" />
        </Button>
    </div>

    <!-- Mobile Toolbar (Bottom) -->
    <div
        class="md:hidden h-16 border-t bg-white flex items-center px-4 gap-4 overflow-x-auto shrink-0 z-20 pb-safe justify-between"
    >
        <button
            class="flex flex-col items-center gap-1 min-w-12"
            onclick={() => openMobileTool("edit")}
        >
            <SlidersHorizontal class="w-5 h-5" />
            <span class="text-[10px]">Edit</span>
        </button>

        <div class="w-px h-8 bg-gray-200 mx-1"></div>

        <button
            class="flex flex-col items-center gap-1 min-w-12 text-red-500"
            onclick={deleteObject}
        >
            <Trash2 class="w-5 h-5" />
            <span class="text-[10px]">Delete</span>
        </button>

        <button
            class="flex flex-col items-center gap-1 min-w-12"
            onclick={deselect}
        >
            <X class="w-5 h-5" />
            <span class="text-[10px]">Done</span>
        </button>
    </div>
{/if}
