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
    import * as fabric from "fabric";

    let textValue = $state("");
    let fontSize = $state(40);
    let opacity = $state(100);
    let fillColor = $state("#000000");
    let backgroundColor = $state("transparent");
    let fontFamily = $state("sans-serif");
    let customFontUrl = $state("");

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

    // Update local state when active object changes
    $effect(() => {
        if (
            editorState.activeObject &&
            (editorState.activeObject.type === "i-text" ||
                editorState.activeObject.type === "text")
        ) {
            const obj = editorState.activeObject as fabric.IText;
            textValue = obj.text || "";
            fontSize = obj.fontSize || 40;
            opacity = (obj.opacity || 1) * 100;
            fillColor = (obj.fill as string) || "#000000";
            backgroundColor = (obj.backgroundColor as string) || "transparent";
            fontFamily = obj.fontFamily || "sans-serif";
        }
    });

    function addText() {
        if (!editorState.canvasInstance) return;

        const text = new fabric.IText("New Text", {
            left: 100,
            top: 100,
            fontFamily: "sans-serif",
            fill: "#000000",
            fontSize: 40,
        });

        editorState.canvasInstance.add(text);
        editorState.canvasInstance.setActiveObject(text);
        editorState.canvasInstance.renderAll();
        editorState.updateLayers();
    }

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
            editorState.updateLayers(); // Update layer name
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
            // If user clears input or sets transparent
            editorState.activeObject.set("backgroundColor", val);
            editorState.canvasInstance?.renderAll();
            backgroundColor = val;
        }
    }

    function updateFontFamily(val: string) {
        if (editorState.activeObject) {
            // Check if it's a web font that needs loading (simple check: not a generic family)
            if (!["sans-serif", "serif", "monospace"].includes(val)) {
                loadWebFont(val);
            }

            editorState.activeObject.set("fontFamily", val);
            editorState.canvasInstance?.renderAll();
            fontFamily = val;
        }
    }

    function loadWebFont(fontName: string) {
        // Basic Web Font Loader using Google Fonts API
        // This assumes the font name matches Google Fonts naming convention
        const linkId = `font-${fontName.replace(/\s+/g, "-").toLowerCase()}`;
        if (!document.getElementById(linkId)) {
            const link = document.createElement("link");
            link.id = linkId;
            link.href = `https://fonts.googleapis.com/css2?family=${fontName.replace(/\s+/g, "+")}&display=swap`;
            link.rel = "stylesheet";
            document.head.appendChild(link);

            // Re-render after font loads (approximate)
            link.onload = () => {
                editorState.canvasInstance?.renderAll();
            };
        }
    }

    function addCustomFont() {
        if (!customFontUrl) return;

        // Extract family name from URL if possible, or ask user
        // For simplicity, we'll try to parse it or just use the URL to load
        // Example URL: https://fonts.googleapis.com/css2?family=Pacifico&display=swap

        try {
            const url = new URL(customFontUrl);
            const familyParam = url.searchParams.get("family");
            if (familyParam) {
                // Handle "Family:wght@..." format
                const familyName = familyParam.split(":")[0];

                // Add to available fonts if not exists
                if (!availableFonts.find((f) => f.value === familyName)) {
                    availableFonts = [
                        ...availableFonts,
                        { name: familyName, value: familyName },
                    ];
                }

                // Load it
                const link = document.createElement("link");
                link.href = customFontUrl;
                link.rel = "stylesheet";
                document.head.appendChild(link);

                // Select it
                updateFontFamily(familyName);
                customFontUrl = "";
            } else {
                alert(
                    "Invalid Google Fonts URL. Please ensure it contains the 'family' parameter.",
                );
            }
        } catch (e) {
            alert("Invalid URL");
        }
    }
</script>

<div class="flex flex-col gap-4">
    <div class="flex items-center gap-2">
        <Button onclick={addText} class="w-full">Add New Text</Button>
    </div>

    {#if editorState.activeObject && (editorState.activeObject.type === "i-text" || editorState.activeObject.type === "text")}
        <div class="space-y-4">
            <div class="space-y-2">
                <Label>Content</Label>
                <Input value={textValue} oninput={updateText} />
            </div>

            <div class="space-y-2">
                <Label>Font Family</Label>
                <div class="flex gap-2">
                    <Select
                        type="single"
                        value={fontFamily}
                        onValueChange={updateFontFamily}
                    >
                        <SelectTrigger class="w-full">
                            <span
                                >{availableFonts.find(
                                    (f) => f.value === fontFamily,
                                )?.name || fontFamily}</span
                            >
                        </SelectTrigger>
                        <SelectContent>
                            {#each availableFonts as font}
                                <SelectItem value={font.value}
                                    >{font.name}</SelectItem
                                >
                            {/each}
                        </SelectContent>
                    </Select>
                </div>

                <div class="flex gap-2 mt-2">
                    <Input
                        placeholder="Google Fonts URL..."
                        bind:value={customFontUrl}
                        class="text-xs"
                    />
                    <Button variant="outline" size="sm" onclick={addCustomFont}
                        >Add</Button
                    >
                </div>
                <p class="text-[10px] text-muted-foreground">
                    Paste a URL like:
                    https://fonts.googleapis.com/css2?family=Pacifico&display=swap
                </p>
            </div>

            <div class="grid grid-cols-2 gap-4">
                <div class="space-y-2">
                    <Label>Size (px)</Label>
                    <Input
                        type="number"
                        value={fontSize}
                        oninput={updateFontSize}
                    />
                </div>
                <div class="space-y-2">
                    <Label>Opacity (%)</Label>
                    <Slider
                        type="single"
                        value={opacity}
                        max={100}
                        step={1}
                        onValueChange={updateOpacity}
                    />
                </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
                <div class="space-y-2">
                    <Label>Text Color</Label>
                    <div class="flex items-center gap-2">
                        <input
                            type="color"
                            value={fillColor}
                            oninput={updateFillColor}
                            class="h-9 w-9 p-0 border rounded cursor-pointer"
                        />
                        <span class="text-xs text-muted-foreground"
                            >{fillColor}</span
                        >
                    </div>
                </div>
                <div class="space-y-2">
                    <Label>Background</Label>
                    <div class="flex items-center gap-2">
                        <input
                            type="color"
                            value={backgroundColor === "transparent"
                                ? "#ffffff"
                                : backgroundColor}
                            oninput={updateBackgroundColor}
                            class="h-9 w-9 p-0 border rounded cursor-pointer"
                        />
                        <Button
                            variant="outline"
                            size="sm"
                            class="h-9 px-2 text-xs"
                            onclick={() => {
                                // @ts-ignore
                                updateBackgroundColor({
                                    target: { value: "" },
                                } as unknown as Event);
                            }}>Clear</Button
                        >
                    </div>
                </div>
            </div>
        </div>
    {/if}
</div>
