import { cn } from '../../utils/cn';

export const Card = ({ children, className, ...props }) => {
  return (
    <div className={cn('card p-6', className)} {...props}>
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className }) => {
  return (
    <div className={cn('mb-4', className)}>
      {children}
    </div>
  );
};

export const CardTitle = ({ children, className }) => {
  return (
    <h3 className={cn('text-lg font-semibold text-gray-900 dark:text-gray-100', className)}>
      {children}
    </h3>
  );
};

export const CardContent = ({ children, className }) => {
  return (
    <div className={cn('', className)}>
      {children}
    </div>
  );
};
