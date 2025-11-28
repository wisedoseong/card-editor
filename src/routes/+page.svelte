<script>
    import { Button } from "$lib/components/ui/button";
    import { goto } from "$app/navigation";
</script>

<div class="flex flex-col items-center justify-center h-dvh gap-4">
    <h1 class="text-4xl font-bold">Card Editor</h1>
    <p class="text-muted-foreground">Create cards with ease.</p>
    <Button onclick={() => goto("/editor")}>Start Editing</Button>
</div>
