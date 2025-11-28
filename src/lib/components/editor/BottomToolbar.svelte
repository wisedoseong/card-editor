<script lang="ts">
    import { Button } from "$lib/components/ui/button";
    import {
        Type,
        Sticker,
        Image as ImageIcon,
        Palette,
        Layers,
    } from "lucide-svelte";
    import { editorState } from "$lib/stores/editorState.svelte";

    const tools = [
        { id: "text", icon: Type, label: "Text" },
        { id: "sticker", icon: Sticker, label: "Sticker" },
        { id: "image", icon: ImageIcon, label: "Image" },
        { id: "background", icon: Palette, label: "Bg" },
        { id: "layers", icon: Layers, label: "Layers" },
    ];

    function selectTool(toolId: string) {
        if (editorState.selectedTool === toolId) {
            editorState.selectedTool = null; // Toggle off
        } else {
            editorState.selectedTool = toolId;
        }
    }
</script>

<div
    class="h-20 border-t bg-background flex items-center justify-around px-2 shrink-0 z-10 pb-safe"
>
    {#each tools as tool}
        <div class="flex flex-col items-center gap-1">
            <Button
                variant={editorState.selectedTool === tool.id
                    ? "secondary"
                    : "ghost"}
                size="icon"
                class="rounded-full w-12 h-12"
                onclick={() => selectTool(tool.id)}
            >
                <svelte:component this={tool.icon} class="w-6 h-6" />
            </Button>
            <span class="text-xs text-muted-foreground">{tool.label}</span>
        </div>
    {/each}
</div>
