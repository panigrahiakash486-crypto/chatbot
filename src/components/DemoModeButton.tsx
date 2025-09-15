import { motion } from 'framer-motion'
import { Play } from 'lucide-react'

interface DemoModeButtonProps {
  onEnableDemo: () => void
}

export function DemoModeButton({ onEnableDemo }: DemoModeButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onEnableDemo}
      className="group flex items-center space-x-2 px-4 py-2 text-muted-foreground hover:text-foreground transition-colors"
    >
      <Play className="w-4 h-4 group-hover:text-primary transition-colors" />
      <span className="text-sm">Try Demo Mode</span>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full border border-primary/20"
      >
        FREE
      </motion.div>
    </motion.button>
  )
}

