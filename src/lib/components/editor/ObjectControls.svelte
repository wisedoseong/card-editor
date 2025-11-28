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
    import { ArrowUp, ArrowDown, Trash2, Copy } from "lucide-svelte";
    import * as fabric from "fabric";

    // State for properties
    let textValue = $state("");
    let fontSize = $state(40);
    let opacity = $state(100);
    let fillColor = $state("#000000");
    let backgroundColor = $state("transparent");
    let fontFamily = $state("sans-serif");
    let customFontUrl = $state("");
    let stickerColor = $state("#000000");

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
        if (!editorState.activeObject) return;

        // Use canvas.getActiveObject() to get the raw object and avoid proxy issues
        if (editorState.canvasInstance) {
            const activeObj = editorState.canvasInstance.getActiveObject();
            if (activeObj) {
                opacity = (activeObj.opacity || 1) * 100;

                if (activeObj.type === "i-text" || activeObj.type === "text") {
                    const obj = activeObj as fabric.IText;
                    textValue = obj.text || "";
                    fontSize = obj.fontSize || 40;
                    fillColor = (obj.fill as string) || "#000000";
                    backgroundColor =
                        (obj.backgroundColor as string) || "transparent";
                    fontFamily = obj.fontFamily || "sans-serif";
                } else if (activeObj.type === "group") {
                    // Sticker
                    // @ts-ignore
                    const objects = activeObj.getObjects();
                    if (objects.length > 0) {
                        stickerColor = (objects[0].fill as string) || "#000000";
                    }
                } else {
                    // Other objects
                    stickerColor = (activeObj.fill as string) || "#000000";
                }
            }
        }
    });

    // Actions
    function moveUp() {
        editorState.moveForward();
    }

    function moveDown() {
        editorState.sendBackwards();
    }

    function deleteObject() {
        editorState.deleteActiveObject();
    }

    function cloneObject() {
        if (editorState.canvasInstance && editorState.activeObject) {
            editorState.activeObject.clone().then((cloned: fabric.Object) => {
                cloned.set({
                    left: cloned.left! + 10,
                    top: cloned.top! + 10,
                    evented: true,
                });
                if (cloned.type === "activeSelection") {
                    // active selection needs a canvas to render.
                    // @ts-ignore
                    cloned.canvas = editorState.canvasInstance!;
                    // @ts-ignore
                    cloned.forEachObject((obj: fabric.Object) => {
                        editorState.canvasInstance!.add(obj);
                    });
                    // this should solve the unselectability
                    cloned.setCoords();
                } else {
                    editorState.canvasInstance!.add(cloned);
                }
                editorState.canvasInstance!.setActiveObject(cloned);
                editorState.canvasInstance!.requestRenderAll();
                editorState.updateLayers();
            });
        }
    }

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

    function addCustomFont() {
        if (!customFontUrl) return;
        try {
            const url = new URL(customFontUrl);
            const familyParam = url.searchParams.get("family");
            if (familyParam) {
                const familyName = familyParam.split(":")[0];
                if (!availableFonts.find((f) => f.value === familyName)) {
                    availableFonts = [
                        ...availableFonts,
                        { name: familyName, value: familyName },
                    ];
                }
                const link = document.createElement("link");
                link.href = customFontUrl;
                link.rel = "stylesheet";
                document.head.appendChild(link);
                updateFontFamily(familyName);
                customFontUrl = "";
            }
        } catch (e) {
            // Ignore invalid URL
        }
    }
</script>

{#if editorState.activeObject}
    <div
        class="absolute top-4 left-1/2 -translate-x-1/2 bg-white shadow-md rounded-full px-4 py-2 flex items-center gap-2 z-20 border"
    >
        <Button
            variant="ghost"
            size="icon"
            class="h-8 w-8"
            onclick={moveUp}
            title="Bring Forward"
        >
            <ArrowUp class="w-4 h-4" />
        </Button>
        <Button
            variant="ghost"
            size="icon"
            class="h-8 w-8"
            onclick={moveDown}
            title="Send Backward"
        >
            <ArrowDown class="w-4 h-4" />
        </Button>
        <div class="w-px h-4 bg-gray-200 mx-1"></div>
        <Button
            variant="ghost"
            size="icon"
            class="h-8 w-8"
            onclick={cloneObject}
            title="Duplicate"
        >
            <Copy class="w-4 h-4" />
        </Button>
        <Button
            variant="ghost"
            size="icon"
            class="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
            onclick={deleteObject}
            title="Delete"
        >
            <Trash2 class="w-4 h-4" />
        </Button>
    </div>
{/if}
