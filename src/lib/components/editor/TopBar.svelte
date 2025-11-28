<script lang="ts">
    import { Button } from "$lib/components/ui/button";
    import { ArrowLeft, Undo, Redo, Download } from "lucide-svelte";
    import { goto } from "$app/navigation";
    import { editorState } from "$lib/stores/editorState.svelte";

    interface Props {
        onUndo?: () => void;
        onRedo?: () => void;
    }

    let { onUndo = () => {}, onRedo = () => {} }: Props = $props();

    function handleSave() {
        if (editorState.canvasInstance) {
            const dataURL = editorState.canvasInstance.toDataURL({
                format: "png",
                quality: 1,
                multiplier: 2, // High resolution
            });

            const link = document.createElement("a");
            link.download = "photo-card.png";
            link.href = dataURL;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    }
</script>

<div
    class="h-14 border-b bg-background flex items-center justify-between px-4 shrink-0 z-10"
>
    <div class="flex items-center gap-2">
        <Button variant="ghost" size="icon" onclick={() => goto("/")}>
            <ArrowLeft class="w-5 h-5" />
        </Button>
    </div>

    <div class="flex items-center gap-2">
        <Button variant="ghost" size="icon" onclick={onUndo}>
            <Undo class="w-5 h-5" />
        </Button>
        <Button variant="ghost" size="icon" onclick={onRedo}>
            <Redo class="w-5 h-5" />
        </Button>
    </div>

    <div class="flex items-center gap-2">
        <Button variant="default" size="sm" class="gap-2" onclick={handleSave}>
            <Download class="w-4 h-4" />
            Save
        </Button>
    </div>
</div>
